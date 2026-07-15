
-- Fix workspace_activity project_id FK (was accidentally pointing at profiles)
ALTER TABLE public.workspace_activity DROP CONSTRAINT workspace_activity_project_id_fkey;
ALTER TABLE public.workspace_activity
  ADD CONSTRAINT workspace_activity_project_id_fkey
  FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;

-- ============ EXTEND PROJECTS ============
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS workspace_frozen BOOLEAN NOT NULL DEFAULT false;

-- ============ CREDIT TRANSACTIONS ============
CREATE TABLE public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount INT NOT NULL,
  kind TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.credit_transactions TO authenticated;
GRANT ALL ON public.credit_transactions TO service_role;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own credit history" ON public.credit_transactions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE INDEX credit_tx_user_idx ON public.credit_transactions(user_id, created_at DESC);

-- ============ REVIEWS ============
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  feedback TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, reviewer_id, reviewee_id),
  CONSTRAINT reviews_not_self CHECK (reviewer_id <> reviewee_id)
);
GRANT SELECT, INSERT ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviews visible to team and reviewee" ON public.reviews
  FOR SELECT TO authenticated USING (
    auth.uid() = reviewer_id
    OR auth.uid() = reviewee_id
    OR public.is_project_teammate(project_id, auth.uid())
  );
CREATE INDEX reviews_reviewee_idx ON public.reviews(reviewee_id, created_at DESC);
CREATE INDEX reviews_project_idx ON public.reviews(project_id);

-- ============ ACHIEVEMENTS ============
CREATE TABLE public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'trophy',
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (user_id, code)
);
GRANT SELECT ON public.achievements TO authenticated;
GRANT SELECT ON public.achievements TO anon;
GRANT ALL ON public.achievements TO service_role;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Achievements visible to everyone" ON public.achievements
  FOR SELECT USING (true);
CREATE INDEX achievements_user_idx ON public.achievements(user_id, unlocked_at DESC);

-- ============ HELPERS ============
CREATE OR REPLACE FUNCTION public.award_credits(
  _user_id UUID, _amount INT, _kind TEXT, _reason TEXT, _project_id UUID
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.credit_transactions(user_id, amount, kind, reason, project_id)
    VALUES (_user_id, _amount, _kind, _reason, _project_id);
  UPDATE public.profiles SET credits = GREATEST(credits + _amount, 0) WHERE id = _user_id;
END; $$;
REVOKE EXECUTE ON FUNCTION public.award_credits(UUID,INT,TEXT,TEXT,UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.unlock_achievement(
  _user_id UUID, _code TEXT, _title TEXT, _description TEXT, _icon TEXT
)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inserted BOOLEAN := false;
BEGIN
  INSERT INTO public.achievements(user_id, code, title, description, icon)
    VALUES (_user_id, _code, _title, _description, _icon)
  ON CONFLICT (user_id, code) DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  IF inserted THEN
    INSERT INTO public.notifications(user_id, kind, title, body, link)
    VALUES (_user_id, 'achievement.unlocked', 'Achievement unlocked: ' || _title, _description, '/credits');
  END IF;
  RETURN inserted;
END; $$;
REVOKE EXECUTE ON FUNCTION public.unlock_achievement(UUID,TEXT,TEXT,TEXT,TEXT) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.recompute_reputation(_user_id UUID)
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  avg_rating NUMERIC;
  review_count INT;
  new_rep INT;
BEGIN
  SELECT AVG(rating)::NUMERIC, COUNT(*) INTO avg_rating, review_count
    FROM public.reviews WHERE reviewee_id = _user_id;
  IF review_count = 0 THEN
    new_rep := 50;
  ELSE
    new_rep := LEAST(100, GREATEST(0, ROUND(avg_rating * 20)::INT));
  END IF;
  UPDATE public.profiles SET reputation = new_rep WHERE id = _user_id;
  RETURN new_rep;
END; $$;
REVOKE EXECUTE ON FUNCTION public.recompute_reputation(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_user_achievements(_user_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  completed_count INT;
  user_credits INT;
  user_rep INT;
  review_count INT;
BEGIN
  SELECT COUNT(*) INTO completed_count FROM public.projects p
    WHERE p.status = 'Completed' AND (
      p.owner_id = _user_id
      OR EXISTS (SELECT 1 FROM public.project_members m WHERE m.project_id = p.id AND m.user_id = _user_id)
    );
  SELECT credits, reputation INTO user_credits, user_rep FROM public.profiles WHERE id = _user_id;
  SELECT COUNT(*) INTO review_count FROM public.reviews WHERE reviewee_id = _user_id;

  IF completed_count >= 1 THEN
    PERFORM public.unlock_achievement(_user_id, 'first_project', 'First Project', 'Completed your very first collaboration.', 'rocket');
  END IF;
  IF completed_count >= 5 THEN
    PERFORM public.unlock_achievement(_user_id, 'team_player', 'Team Player', 'Completed 5 projects together with teams.', 'users');
  END IF;
  IF completed_count >= 10 THEN
    PERFORM public.unlock_achievement(_user_id, 'veteran', 'Veteran Builder', '10 completed projects — a true SkillBridge veteran.', 'shield');
  END IF;
  IF user_credits >= 500 THEN
    PERFORM public.unlock_achievement(_user_id, 'credits_500', '500 Credits', 'Earned 500 credits on SkillBridge.', 'coins');
  END IF;
  IF user_credits >= 2000 THEN
    PERFORM public.unlock_achievement(_user_id, 'credits_2000', 'Credit Baron', 'Earned 2000 credits — impressive.', 'gem');
  END IF;
  IF user_rep >= 80 AND review_count >= 3 THEN
    PERFORM public.unlock_achievement(_user_id, 'reputation_80', 'Trusted Collaborator', 'Reached 80 reputation from teammate reviews.', 'star');
  END IF;
  IF review_count >= 10 THEN
    PERFORM public.unlock_achievement(_user_id, 'reviewed_10', 'Well Reviewed', 'Received 10 teammate reviews.', 'medal');
  END IF;
END; $$;
REVOKE EXECUTE ON FUNCTION public.check_user_achievements(UUID) FROM PUBLIC, anon, authenticated;

-- ============ COMPLETE PROJECT ============
CREATE OR REPLACE FUNCTION public.complete_project(_project_id UUID)
RETURNS public.projects LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p public.projects%ROWTYPE;
  m RECORD;
  team_count INT;
  member_credits INT;
  owner_bonus INT;
BEGIN
  SELECT * INTO p FROM public.projects WHERE id = _project_id;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Project not found'; END IF;
  IF p.owner_id <> auth.uid() THEN RAISE EXCEPTION 'Only the project owner can mark it complete'; END IF;
  IF p.status = 'Completed' THEN RAISE EXCEPTION 'Project is already completed'; END IF;

  UPDATE public.projects
    SET status = 'Completed', completed_at = now(), workspace_frozen = true
    WHERE id = _project_id
    RETURNING * INTO p;

  SELECT COUNT(*) INTO team_count FROM public.project_members WHERE project_id = _project_id;
  member_credits := GREATEST(p.credits, 10);
  owner_bonus := GREATEST(p.credits, 10) + 25;

  PERFORM public.award_credits(p.owner_id, owner_bonus,
    'project.completed.owner', 'Completed "' || p.title || '" as owner', p.id);

  FOR m IN
    SELECT pm.user_id FROM public.project_members pm WHERE pm.project_id = _project_id
  LOOP
    PERFORM public.award_credits(m.user_id, member_credits,
      'project.completed.member', 'Contributed to "' || p.title || '"', p.id);
    INSERT INTO public.notifications(user_id, kind, title, body, link)
      VALUES (m.user_id, 'project.completed',
        'Project completed 🎉',
        '"' || p.title || '" is complete. Please review your teammates.',
        '/projects/' || p.id::text);
    PERFORM public.check_user_achievements(m.user_id);
  END LOOP;

  INSERT INTO public.notifications(user_id, kind, title, body, link)
    VALUES (p.owner_id, 'project.completed',
      'Project completed 🎉',
      '"' || p.title || '" marked complete. Please review your teammates.',
      '/projects/' || p.id::text);
  PERFORM public.check_user_achievements(p.owner_id);

  RETURN p;
END; $$;
GRANT EXECUTE ON FUNCTION public.complete_project(UUID) TO authenticated;

-- ============ SUBMIT REVIEW ============
CREATE OR REPLACE FUNCTION public.submit_review(
  _project_id UUID, _reviewee_id UUID, _rating INT, _feedback TEXT, _tags TEXT[]
)
RETURNS public.reviews LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p public.projects%ROWTYPE;
  r public.reviews%ROWTYPE;
  is_reviewer_teammate BOOLEAN;
  is_reviewee_teammate BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _rating < 1 OR _rating > 5 THEN RAISE EXCEPTION 'Rating must be 1-5'; END IF;
  IF auth.uid() = _reviewee_id THEN RAISE EXCEPTION 'You cannot review yourself'; END IF;

  SELECT * INTO p FROM public.projects WHERE id = _project_id;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Project not found'; END IF;
  IF p.status <> 'Completed' THEN RAISE EXCEPTION 'Reviews open only after the project is completed'; END IF;

  is_reviewer_teammate := public.is_project_teammate(_project_id, auth.uid());
  is_reviewee_teammate := public.is_project_teammate(_project_id, _reviewee_id);
  IF NOT is_reviewer_teammate THEN RAISE EXCEPTION 'You must be on this team to submit a review'; END IF;
  IF NOT is_reviewee_teammate THEN RAISE EXCEPTION 'Reviewee must be on the same team'; END IF;

  INSERT INTO public.reviews(project_id, reviewer_id, reviewee_id, rating, feedback, tags)
    VALUES (_project_id, auth.uid(), _reviewee_id, _rating, COALESCE(_feedback,''), COALESCE(_tags,'{}'))
    RETURNING * INTO r;

  PERFORM public.recompute_reputation(_reviewee_id);
  PERFORM public.award_credits(auth.uid(), 5, 'review.submitted',
    'Submitted a review on "' || p.title || '"', p.id);
  PERFORM public.check_user_achievements(_reviewee_id);
  PERFORM public.check_user_achievements(auth.uid());

  INSERT INTO public.notifications(user_id, kind, title, body, link)
    VALUES (_reviewee_id, 'review.received', 'You received a new review',
      'A teammate reviewed you on "' || p.title || '"',
      '/credits');

  RETURN r;
END; $$;
GRANT EXECUTE ON FUNCTION public.submit_review(UUID,UUID,INT,TEXT,TEXT[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_workspace_not_frozen()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  frozen BOOLEAN;
  pid UUID;
BEGIN
  pid := COALESCE(NEW.project_id, OLD.project_id);
  SELECT workspace_frozen INTO frozen FROM public.projects WHERE id = pid;
  IF frozen THEN
    RAISE EXCEPTION 'This workspace is frozen — the project has been completed';
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.enforce_workspace_not_frozen() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER ws_messages_freeze BEFORE INSERT OR UPDATE OR DELETE ON public.workspace_messages
  FOR EACH ROW EXECUTE FUNCTION public.enforce_workspace_not_frozen();
CREATE TRIGGER ws_tasks_freeze BEFORE INSERT OR UPDATE OR DELETE ON public.workspace_tasks
  FOR EACH ROW EXECUTE FUNCTION public.enforce_workspace_not_frozen();
CREATE TRIGGER ws_files_freeze BEFORE INSERT OR UPDATE OR DELETE ON public.workspace_files
  FOR EACH ROW EXECUTE FUNCTION public.enforce_workspace_not_frozen();
CREATE TRIGGER ws_ann_freeze BEFORE INSERT OR UPDATE OR DELETE ON public.workspace_announcements
  FOR EACH ROW EXECUTE FUNCTION public.enforce_workspace_not_frozen();
