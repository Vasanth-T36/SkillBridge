
CREATE TABLE public.recent_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  query TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'all',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, query, kind)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recent_searches TO authenticated;
GRANT ALL ON public.recent_searches TO service_role;
ALTER TABLE public.recent_searches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own recent searches" ON public.recent_searches FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own recent searches" ON public.recent_searches FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own recent searches" ON public.recent_searches FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own recent searches" ON public.recent_searches FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX recent_searches_user_idx ON public.recent_searches (user_id, created_at DESC);

CREATE TABLE public.search_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  event TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT, query TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT INSERT ON public.search_events TO authenticated;
GRANT ALL ON public.search_events TO service_role;
ALTER TABLE public.search_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users log own search events" ON public.search_events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() OR user_id IS NULL);
CREATE INDEX search_events_target_idx ON public.search_events (target_type, target_id, created_at DESC);
CREATE INDEX search_events_created_idx ON public.search_events (created_at DESC);

CREATE OR REPLACE FUNCTION public.record_search(_query TEXT, _kind TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR length(trim(_query)) = 0 THEN RETURN; END IF;
  INSERT INTO public.recent_searches (user_id, query, kind) VALUES (auth.uid(), trim(_query), COALESCE(_kind,'all'))
    ON CONFLICT (user_id, query, kind) DO UPDATE SET created_at = now();
  DELETE FROM public.recent_searches r WHERE r.user_id = auth.uid()
    AND r.id NOT IN (SELECT id FROM public.recent_searches WHERE user_id = auth.uid() ORDER BY created_at DESC LIMIT 20);
END; $$;
GRANT EXECUTE ON FUNCTION public.record_search(TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.search_students(
  _q TEXT, _college TEXT DEFAULT NULL, _department TEXT DEFAULT NULL, _year TEXT DEFAULT NULL,
  _skills TEXT[] DEFAULT NULL, _min_reputation INT DEFAULT NULL, _min_credits INT DEFAULT NULL,
  _sort TEXT DEFAULT 'relevance', _limit INT DEFAULT 20, _offset INT DEFAULT 0
) RETURNS TABLE (
  id UUID, full_name TEXT, avatar_url TEXT, bio TEXT, college TEXT, department TEXT, year TEXT,
  skills TEXT[], reputation INT, credits INT, rank REAL, total BIGINT
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH q AS (SELECT NULLIF(trim(coalesce(_q,'')), '') AS term),
  base AS (
    SELECT p.*,
      CASE WHEN (SELECT term FROM q) IS NULL THEN 0::real
        ELSE (ts_rank(public.profile_search_doc(p.full_name, p.bio, p.college, p.department, p.skills),
                     websearch_to_tsquery('simple', (SELECT term FROM q))) + similarity(p.full_name, (SELECT term FROM q)) * 0.6)::real
      END AS match_rank
    FROM public.profiles p
    WHERE ((SELECT term FROM q) IS NULL
        OR public.profile_search_doc(p.full_name, p.bio, p.college, p.department, p.skills) @@ websearch_to_tsquery('simple', (SELECT term FROM q))
        OR p.full_name ILIKE '%' || (SELECT term FROM q) || '%')
      AND (_college IS NULL OR p.college ILIKE _college)
      AND (_department IS NULL OR p.department ILIKE _department)
      AND (_year IS NULL OR p.year = _year)
      AND (_skills IS NULL OR p.skills && _skills)
      AND (_min_reputation IS NULL OR p.reputation >= _min_reputation)
      AND (_min_credits IS NULL OR p.credits >= _min_credits)
  ),
  counted AS (SELECT COUNT(*)::bigint AS c FROM base)
  SELECT b.id, b.full_name, b.avatar_url, b.bio, b.college, b.department, b.year, b.skills, b.reputation, b.credits, b.match_rank, (SELECT c FROM counted)
  FROM base b
  ORDER BY
    CASE WHEN _sort = 'reputation' THEN -b.reputation END,
    CASE WHEN _sort = 'credits' THEN -b.credits END,
    CASE WHEN _sort = 'newest' THEN extract(epoch from b.created_at) * -1 END,
    b.match_rank DESC NULLS LAST, b.reputation DESC
  LIMIT GREATEST(0, LEAST(_limit, 100)) OFFSET GREATEST(0, _offset);
$$;
GRANT EXECUTE ON FUNCTION public.search_students(TEXT,TEXT,TEXT,TEXT,TEXT[],INT,INT,TEXT,INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.search_projects(
  _q TEXT, _category TEXT DEFAULT NULL, _status TEXT DEFAULT NULL, _difficulty TEXT DEFAULT NULL,
  _skills TEXT[] DEFAULT NULL, _tech TEXT[] DEFAULT NULL, _min_credits INT DEFAULT NULL,
  _sort TEXT DEFAULT 'relevance', _limit INT DEFAULT 20, _offset INT DEFAULT 0
) RETURNS TABLE (
  id UUID, owner_id UUID, title TEXT, summary TEXT, category TEXT, status TEXT, difficulty TEXT,
  skills TEXT[], tech_stack TEXT[], credits INT, cover_image_url TEXT, created_at TIMESTAMPTZ,
  owner_name TEXT, owner_avatar TEXT, owner_college TEXT, rank REAL, total BIGINT
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH q AS (SELECT NULLIF(trim(coalesce(_q,'')), '') AS term),
  base AS (
    SELECT pr.*,
      CASE WHEN (SELECT term FROM q) IS NULL THEN 0::real
        ELSE (ts_rank(public.project_search_doc(pr.title, pr.summary, pr.description, pr.category, pr.skills, pr.tech_stack),
                     websearch_to_tsquery('simple', (SELECT term FROM q))) + similarity(pr.title, (SELECT term FROM q)) * 0.6)::real
      END AS match_rank
    FROM public.projects pr
    WHERE ((SELECT term FROM q) IS NULL
        OR public.project_search_doc(pr.title, pr.summary, pr.description, pr.category, pr.skills, pr.tech_stack) @@ websearch_to_tsquery('simple', (SELECT term FROM q))
        OR pr.title ILIKE '%' || (SELECT term FROM q) || '%')
      AND (_category IS NULL OR pr.category = _category)
      AND (_status IS NULL OR pr.status::text = _status)
      AND (_difficulty IS NULL OR pr.difficulty::text = _difficulty)
      AND (_skills IS NULL OR pr.skills && _skills)
      AND (_tech IS NULL OR pr.tech_stack && _tech)
      AND (_min_credits IS NULL OR pr.credits >= _min_credits)
  ),
  counted AS (SELECT COUNT(*)::bigint AS c FROM base)
  SELECT b.id, b.owner_id, b.title, b.summary, b.category, b.status::text, b.difficulty::text, b.skills, b.tech_stack,
         b.credits, b.cover_image_url, b.created_at, pf.full_name, pf.avatar_url, pf.college, b.match_rank, (SELECT c FROM counted)
  FROM base b LEFT JOIN public.profiles pf ON pf.id = b.owner_id
  ORDER BY
    CASE WHEN _sort = 'newest' THEN extract(epoch from b.created_at) * -1 END,
    CASE WHEN _sort = 'credits' THEN -b.credits END,
    b.match_rank DESC NULLS LAST, b.created_at DESC
  LIMIT GREATEST(0, LEAST(_limit, 100)) OFFSET GREATEST(0, _offset);
$$;
GRANT EXECUTE ON FUNCTION public.search_projects(TEXT,TEXT,TEXT,TEXT,TEXT[],TEXT[],INT,TEXT,INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.search_posts(
  _q TEXT, _kind TEXT DEFAULT NULL, _sort TEXT DEFAULT 'relevance', _limit INT DEFAULT 20, _offset INT DEFAULT 0
) RETURNS TABLE (
  id UUID, author_id UUID, kind TEXT, content TEXT, created_at TIMESTAMPTZ,
  likes_count INT, comments_count INT, author_name TEXT, author_avatar TEXT, author_college TEXT, rank REAL, total BIGINT
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH q AS (SELECT NULLIF(trim(coalesce(_q,'')), '') AS term),
  base AS (
    SELECT po.*,
      CASE WHEN (SELECT term FROM q) IS NULL THEN 0::real
        ELSE ts_rank(public.post_search_doc(po.content), websearch_to_tsquery('simple', (SELECT term FROM q)))::real END AS match_rank
    FROM public.posts po
    WHERE po.is_deleted = false AND po.visibility = 'public'
      AND ((SELECT term FROM q) IS NULL
           OR public.post_search_doc(po.content) @@ websearch_to_tsquery('simple', (SELECT term FROM q))
           OR po.content ILIKE '%' || (SELECT term FROM q) || '%')
      AND (_kind IS NULL OR po.kind::text = _kind)
  ),
  counted AS (SELECT COUNT(*)::bigint AS c FROM base)
  SELECT b.id, b.author_id, b.kind::text, b.content, b.created_at, b.likes_count, b.comments_count,
         pf.full_name, pf.avatar_url, pf.college, b.match_rank, (SELECT c FROM counted)
  FROM base b LEFT JOIN public.profiles pf ON pf.id = b.author_id
  ORDER BY
    CASE WHEN _sort = 'newest' THEN extract(epoch from b.created_at) * -1 END,
    CASE WHEN _sort = 'popular' THEN -(b.likes_count + b.comments_count * 2) END,
    b.match_rank DESC NULLS LAST, b.created_at DESC
  LIMIT GREATEST(0, LEAST(_limit, 100)) OFFSET GREATEST(0, _offset);
$$;
GRANT EXECUTE ON FUNCTION public.search_posts(TEXT,TEXT,TEXT,INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.search_colleges(_q TEXT, _limit INT DEFAULT 20, _offset INT DEFAULT 0)
RETURNS TABLE (name TEXT, student_count BIGINT, project_count BIGINT, total BIGINT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH q AS (SELECT NULLIF(trim(coalesce(_q,'')), '') AS term),
  agg AS (SELECT p.college AS name, COUNT(*)::bigint AS student_count FROM public.profiles p
    WHERE coalesce(p.college,'') <> '' AND ((SELECT term FROM q) IS NULL OR p.college ILIKE '%' || (SELECT term FROM q) || '%') GROUP BY p.college),
  proj_agg AS (SELECT pf.college AS name, COUNT(pr.id)::bigint AS project_count FROM public.projects pr JOIN public.profiles pf ON pf.id = pr.owner_id WHERE coalesce(pf.college,'') <> '' GROUP BY pf.college),
  merged AS (SELECT a.name, a.student_count, COALESCE(pa.project_count, 0) AS project_count FROM agg a LEFT JOIN proj_agg pa USING (name)),
  counted AS (SELECT COUNT(*)::bigint AS c FROM merged)
  SELECT m.name, m.student_count, m.project_count, (SELECT c FROM counted) FROM merged m
  ORDER BY m.student_count DESC, m.name ASC LIMIT GREATEST(0, LEAST(_limit, 100)) OFFSET GREATEST(0, _offset);
$$;
GRANT EXECUTE ON FUNCTION public.search_colleges(TEXT,INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.search_skills(_q TEXT, _limit INT DEFAULT 30, _offset INT DEFAULT 0)
RETURNS TABLE (name TEXT, people_count BIGINT, project_count BIGINT, total BIGINT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH q AS (SELECT NULLIF(trim(coalesce(_q,'')), '') AS term),
  people_skills AS (SELECT lower(trim(s)) AS name, COUNT(*)::bigint AS people_count FROM public.profiles p, unnest(p.skills) s WHERE trim(s) <> '' GROUP BY lower(trim(s))),
  project_skills AS (SELECT lower(trim(s)) AS name, COUNT(*)::bigint AS project_count FROM public.projects pr, unnest(pr.skills || pr.tech_stack) s WHERE trim(s) <> '' GROUP BY lower(trim(s))),
  merged AS (SELECT COALESCE(ps.name, prs.name) AS name, COALESCE(ps.people_count, 0) AS people_count, COALESCE(prs.project_count, 0) AS project_count FROM people_skills ps FULL OUTER JOIN project_skills prs ON ps.name = prs.name),
  filtered AS (SELECT * FROM merged WHERE (SELECT term FROM q) IS NULL OR name ILIKE '%' || lower((SELECT term FROM q)) || '%'),
  counted AS (SELECT COUNT(*)::bigint AS c FROM filtered)
  SELECT f.name, f.people_count, f.project_count, (SELECT c FROM counted) FROM filtered f
  ORDER BY (f.people_count + f.project_count) DESC, f.name ASC LIMIT GREATEST(0, LEAST(_limit, 100)) OFFSET GREATEST(0, _offset);
$$;
GRANT EXECUTE ON FUNCTION public.search_skills(TEXT,INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.search_achievements(_q TEXT, _limit INT DEFAULT 20, _offset INT DEFAULT 0)
RETURNS TABLE (
  id UUID, user_id UUID, code TEXT, title TEXT, description TEXT, icon TEXT, unlocked_at TIMESTAMPTZ,
  user_name TEXT, user_avatar TEXT, rank REAL, total BIGINT
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH q AS (SELECT NULLIF(trim(coalesce(_q,'')), '') AS term),
  base AS (
    SELECT a.*,
      CASE WHEN (SELECT term FROM q) IS NULL THEN 0::real
        ELSE ts_rank(public.achievement_search_doc(a.title, a.description), websearch_to_tsquery('simple', (SELECT term FROM q)))::real END AS match_rank
    FROM public.achievements a
    WHERE (SELECT term FROM q) IS NULL
       OR public.achievement_search_doc(a.title, a.description) @@ websearch_to_tsquery('simple', (SELECT term FROM q))
       OR a.title ILIKE '%' || (SELECT term FROM q) || '%'
  ),
  counted AS (SELECT COUNT(*)::bigint AS c FROM base)
  SELECT b.id, b.user_id, b.code, b.title, b.description, b.icon, b.unlocked_at, pf.full_name, pf.avatar_url, b.match_rank, (SELECT c FROM counted)
  FROM base b LEFT JOIN public.profiles pf ON pf.id = b.user_id
  ORDER BY b.match_rank DESC NULLS LAST, b.unlocked_at DESC LIMIT GREATEST(0, LEAST(_limit, 100)) OFFSET GREATEST(0, _offset);
$$;
GRANT EXECUTE ON FUNCTION public.search_achievements(TEXT,INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.search_autocomplete(_q TEXT, _limit_per_kind INT DEFAULT 5)
RETURNS TABLE (kind TEXT, id TEXT, label TEXT, sublabel TEXT, avatar_url TEXT, rank REAL)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH q AS (SELECT NULLIF(trim(coalesce(_q,'')), '') AS term)
  (SELECT 'student'::text, p.id::text, p.full_name, NULLIF(p.college,''), p.avatar_url,
          (similarity(p.full_name, (SELECT term FROM q)) + similarity(coalesce(p.college,''), (SELECT term FROM q)) * 0.4)::real
   FROM public.profiles p, q WHERE q.term IS NOT NULL AND (p.full_name ILIKE q.term || '%' OR p.full_name % q.term)
   ORDER BY 6 DESC NULLS LAST LIMIT GREATEST(0, LEAST(_limit_per_kind, 10)))
  UNION ALL
  (SELECT 'project'::text, pr.id::text, pr.title, NULLIF(pr.category,''), pr.cover_image_url,
          (similarity(pr.title, (SELECT term FROM q)))::real
   FROM public.projects pr, q WHERE q.term IS NOT NULL AND (pr.title ILIKE q.term || '%' OR pr.title % q.term)
   ORDER BY 6 DESC NULLS LAST LIMIT GREATEST(0, LEAST(_limit_per_kind, 10)))
  UNION ALL
  (SELECT 'college'::text, p.college, p.college, NULL, NULL,
          similarity(p.college, (SELECT term FROM q))::real
   FROM (SELECT DISTINCT college FROM public.profiles WHERE coalesce(college,'') <> '') p, q
   WHERE q.term IS NOT NULL AND (p.college ILIKE q.term || '%' OR p.college % q.term)
   ORDER BY 6 DESC NULLS LAST LIMIT GREATEST(0, LEAST(_limit_per_kind, 10)))
  UNION ALL
  (SELECT 'skill'::text, s.name, s.name, NULL, NULL,
          similarity(s.name, lower((SELECT term FROM q)))::real
   FROM (SELECT DISTINCT lower(trim(x)) AS name FROM public.profiles p, unnest(p.skills) x WHERE trim(x) <> ''
         UNION SELECT DISTINCT lower(trim(x)) FROM public.projects pr, unnest(pr.skills || pr.tech_stack) x WHERE trim(x) <> '') s, q
   WHERE q.term IS NOT NULL AND (s.name ILIKE lower(q.term) || '%' OR s.name % lower(q.term))
   ORDER BY 6 DESC NULLS LAST LIMIT GREATEST(0, LEAST(_limit_per_kind, 10)));
$$;
GRANT EXECUTE ON FUNCTION public.search_autocomplete(TEXT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.trending_projects(_days INT DEFAULT 14, _limit INT DEFAULT 12)
RETURNS TABLE (
  id UUID, owner_id UUID, title TEXT, summary TEXT, category TEXT, skills TEXT[], tech_stack TEXT[],
  status TEXT, credits INT, cover_image_url TEXT, created_at TIMESTAMPTZ,
  owner_name TEXT, owner_avatar TEXT, owner_college TEXT, score REAL
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH win AS (SELECT (now() - make_interval(days => GREATEST(1, _days))) AS since),
  app_counts AS (SELECT a.project_id, COUNT(*)::real AS apps FROM public.applications a, win WHERE a.created_at >= win.since GROUP BY a.project_id),
  post_counts AS (SELECT po.project_id, COUNT(*)::real AS posts FROM public.posts po, win WHERE po.project_id IS NOT NULL AND po.created_at >= win.since AND po.is_deleted = false GROUP BY po.project_id),
  scored AS (
    SELECT pr.*, (COALESCE(ac.apps,0) * 2.0 + COALESCE(pc.posts,0) * 1.5 + (CASE WHEN pr.created_at >= (SELECT since FROM win) THEN 3.0 ELSE 0 END)) AS score
    FROM public.projects pr LEFT JOIN app_counts ac ON ac.project_id = pr.id LEFT JOIN post_counts pc ON pc.project_id = pr.id
    WHERE pr.status <> 'Completed'
  )
  SELECT s.id, s.owner_id, s.title, s.summary, s.category, s.skills, s.tech_stack, s.status::text, s.credits, s.cover_image_url, s.created_at,
         pf.full_name, pf.avatar_url, pf.college, s.score::real
  FROM scored s LEFT JOIN public.profiles pf ON pf.id = s.owner_id
  WHERE s.score > 0 ORDER BY s.score DESC, s.created_at DESC LIMIT GREATEST(0, LEAST(_limit, 50));
$$;
GRANT EXECUTE ON FUNCTION public.trending_projects(INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.trending_technologies(_days INT DEFAULT 30, _limit INT DEFAULT 12)
RETURNS TABLE (name TEXT, project_count BIGINT, growth_score REAL)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH win AS (SELECT (now() - make_interval(days => GREATEST(1, _days))) AS since),
  recent AS (SELECT lower(trim(t)) AS name, COUNT(*)::real AS c FROM public.projects pr, unnest(pr.tech_stack || pr.skills) AS t, win WHERE pr.created_at >= win.since AND trim(t) <> '' GROUP BY lower(trim(t))),
  overall AS (SELECT lower(trim(t)) AS name, COUNT(*)::real AS c FROM public.projects pr, unnest(pr.tech_stack || pr.skills) AS t WHERE trim(t) <> '' GROUP BY lower(trim(t)))
  SELECT r.name, r.c::bigint, (r.c / NULLIF(o.c, 0))::real FROM recent r JOIN overall o USING (name)
  ORDER BY (r.c * (r.c / NULLIF(o.c, 0))) DESC NULLS LAST, r.c DESC LIMIT GREATEST(0, LEAST(_limit, 50));
$$;
GRANT EXECUTE ON FUNCTION public.trending_technologies(INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.trending_posts(_days INT DEFAULT 7, _limit INT DEFAULT 10)
RETURNS TABLE (
  id UUID, author_id UUID, kind TEXT, content TEXT, created_at TIMESTAMPTZ,
  likes_count INT, comments_count INT, author_name TEXT, author_avatar TEXT, author_college TEXT, score REAL
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH win AS (SELECT (now() - make_interval(days => GREATEST(1, _days))) AS since)
  SELECT po.id, po.author_id, po.kind::text, po.content, po.created_at, po.likes_count, po.comments_count,
         pf.full_name, pf.avatar_url, pf.college,
         (po.likes_count * 1.0 + po.comments_count * 2.0 + GREATEST(0, 5 - EXTRACT(epoch FROM (now() - po.created_at))/86400.0))::real
  FROM public.posts po LEFT JOIN public.profiles pf ON pf.id = po.author_id, win
  WHERE po.is_deleted = false AND po.visibility = 'public' AND po.created_at >= win.since
  ORDER BY 11 DESC, po.created_at DESC LIMIT GREATEST(0, LEAST(_limit, 50));
$$;
GRANT EXECUTE ON FUNCTION public.trending_posts(INT,INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.suggested_people(_limit INT DEFAULT 8)
RETURNS TABLE (
  id UUID, full_name TEXT, avatar_url TEXT, college TEXT, department TEXT, year TEXT,
  skills TEXT[], reputation INT, shared_skills INT, same_college BOOLEAN, mutual_follows INT, score REAL
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH me AS (SELECT id AS uid, college AS ucollege, skills AS uskills FROM public.profiles WHERE id = auth.uid()),
  my_skills AS (SELECT unnest(uskills) AS s FROM me),
  candidates AS (
    SELECT p.* FROM public.profiles p, me
    WHERE p.id <> me.uid
      AND NOT EXISTS (SELECT 1 FROM public.follows f WHERE f.follower_id = me.uid AND f.following_id = p.id)
  ),
  scored AS (
    SELECT c.id, c.full_name, c.avatar_url, c.college, c.department, c.year, c.skills, c.reputation,
      (SELECT COUNT(*)::int FROM unnest(c.skills) cs WHERE cs IN (SELECT s FROM my_skills)) AS shared_skills,
      (c.college IS NOT NULL AND c.college = (SELECT ucollege FROM me) AND c.college <> '') AS same_college,
      (SELECT COUNT(*)::int FROM public.follows f1
        WHERE f1.follower_id = (SELECT uid FROM me)
          AND EXISTS (SELECT 1 FROM public.follows f2 WHERE f2.follower_id = f1.following_id AND f2.following_id = c.id)
      ) AS mutual_follows,
      c.reputation AS rep
    FROM candidates c
  )
  SELECT id, full_name, avatar_url, college, department, year, skills, reputation, shared_skills, same_college, mutual_follows,
    (shared_skills * 3.0 + (CASE WHEN same_college THEN 4.0 ELSE 0 END) + mutual_follows * 2.5 + rep / 100.0)::real
  FROM scored
  WHERE (shared_skills > 0 OR same_college OR mutual_follows > 0 OR rep >= 60)
  ORDER BY 12 DESC, reputation DESC LIMIT GREATEST(0, LEAST(_limit, 30));
$$;
GRANT EXECUTE ON FUNCTION public.suggested_people(INT) TO authenticated;

CREATE OR REPLACE FUNCTION public.suggested_projects(_limit INT DEFAULT 8)
RETURNS TABLE (
  id UUID, owner_id UUID, title TEXT, summary TEXT, category TEXT, skills TEXT[], tech_stack TEXT[],
  status TEXT, credits INT, cover_image_url TEXT, created_at TIMESTAMPTZ,
  owner_name TEXT, owner_avatar TEXT, owner_college TEXT, shared_skills INT, score REAL
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH me AS (SELECT id AS uid, college AS ucollege, skills AS uskills FROM public.profiles WHERE id = auth.uid()),
  my_skills_lc AS (SELECT lower(unnest(uskills)) AS s FROM me),
  candidates AS (
    SELECT pr.* FROM public.projects pr, me
    WHERE pr.owner_id <> me.uid AND pr.status = 'Open'
      AND NOT EXISTS (SELECT 1 FROM public.applications a WHERE a.project_id = pr.id AND a.applicant_id = me.uid)
      AND NOT EXISTS (SELECT 1 FROM public.project_members pm WHERE pm.project_id = pr.id AND pm.user_id = me.uid)
  ),
  scored AS (
    SELECT c.*,
      (SELECT COUNT(*)::int FROM unnest(c.skills || c.tech_stack) x WHERE lower(x) IN (SELECT s FROM my_skills_lc)) AS shared_skills
    FROM candidates c
  )
  SELECT s.id, s.owner_id, s.title, s.summary, s.category, s.skills, s.tech_stack, s.status::text, s.credits, s.cover_image_url, s.created_at,
         pf.full_name, pf.avatar_url, pf.college, s.shared_skills,
         (s.shared_skills * 3.0 + s.credits * 0.02 + GREATEST(0, 5 - EXTRACT(epoch FROM (now() - s.created_at))/86400.0))::real
  FROM scored s LEFT JOIN public.profiles pf ON pf.id = s.owner_id
  WHERE s.shared_skills > 0
  ORDER BY 16 DESC, s.created_at DESC LIMIT GREATEST(0, LEAST(_limit, 30));
$$;
GRANT EXECUTE ON FUNCTION public.suggested_projects(INT) TO authenticated;
