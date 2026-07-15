
-- ============ ENUMS ============
CREATE TYPE public.post_kind AS ENUM ('text','image','video','link','project','achievement','project_completed','milestone');
CREATE TYPE public.post_visibility AS ENUM ('public','followers','private');
CREATE TYPE public.media_kind AS ENUM ('image','video');
CREATE TYPE public.report_status AS ENUM ('open','reviewed','dismissed');

-- ============ POSTS ============
CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind public.post_kind NOT NULL DEFAULT 'text',
  content TEXT NOT NULL DEFAULT '',
  visibility public.post_visibility NOT NULL DEFAULT 'public',
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  achievement_id UUID REFERENCES public.achievements(id) ON DELETE SET NULL,
  link_url TEXT,
  link_title TEXT,
  link_description TEXT,
  link_image_url TEXT,
  pinned BOOLEAN NOT NULL DEFAULT false,
  edited_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  likes_count INT NOT NULL DEFAULT 0,
  comments_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.posts TO service_role;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Posts visible to everyone" ON public.posts
  FOR SELECT USING (is_deleted = false AND visibility = 'public');
CREATE POLICY "Author sees own posts always" ON public.posts
  FOR SELECT TO authenticated USING (author_id = auth.uid());
CREATE POLICY "Users create their own posts" ON public.posts
  FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
CREATE POLICY "Author updates own posts" ON public.posts
  FOR UPDATE TO authenticated USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());
CREATE POLICY "Author deletes own posts" ON public.posts
  FOR DELETE TO authenticated USING (author_id = auth.uid());

CREATE INDEX posts_feed_idx ON public.posts (created_at DESC) WHERE is_deleted = false;
CREATE INDEX posts_author_idx ON public.posts (author_id, created_at DESC);
CREATE INDEX posts_project_idx ON public.posts (project_id);

CREATE TRIGGER posts_set_updated_at BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ POST MEDIA ============
CREATE TABLE public.post_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  media_type public.media_kind NOT NULL DEFAULT 'image',
  position INT NOT NULL DEFAULT 0,
  width INT,
  height INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.post_media TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_media TO authenticated;
GRANT ALL ON public.post_media TO service_role;
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Post media visible with post" ON public.post_media
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.is_deleted = false));
CREATE POLICY "Author manages own post media" ON public.post_media
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = auth.uid()));

CREATE INDEX post_media_post_idx ON public.post_media (post_id, position);

-- ============ POST LIKES ============
CREATE TABLE public.post_likes (
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT ON public.post_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.post_likes TO authenticated;
GRANT ALL ON public.post_likes TO service_role;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Post likes visible to everyone" ON public.post_likes FOR SELECT USING (true);
CREATE POLICY "Users like as themselves" ON public.post_likes
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users remove own likes" ON public.post_likes
  FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE INDEX post_likes_user_idx ON public.post_likes (user_id, created_at DESC);

-- ============ COMMENTS (1 level of replies) ============
CREATE TABLE public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  likes_count INT NOT NULL DEFAULT 0,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments visible on visible posts" ON public.comments
  FOR SELECT USING (
    is_deleted = false AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id AND p.is_deleted = false
        AND (p.visibility = 'public' OR p.author_id = auth.uid())
    )
  );
CREATE POLICY "Author sees own comments always" ON public.comments
  FOR SELECT TO authenticated USING (author_id = auth.uid());
CREATE POLICY "Users comment as themselves" ON public.comments
  FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
CREATE POLICY "Author edits own comment" ON public.comments
  FOR UPDATE TO authenticated USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());
CREATE POLICY "Author or post-owner deletes comment" ON public.comments
  FOR DELETE TO authenticated USING (
    author_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = auth.uid())
  );

CREATE INDEX comments_post_idx ON public.comments (post_id, created_at);
CREATE INDEX comments_parent_idx ON public.comments (parent_id, created_at);
CREATE TRIGGER comments_set_updated_at BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enforce single reply depth (parent must itself be a top-level comment)
CREATE OR REPLACE FUNCTION public.enforce_comment_depth()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent_parent UUID;
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    SELECT parent_id INTO parent_parent FROM public.comments WHERE id = NEW.parent_id;
    IF parent_parent IS NOT NULL THEN
      RAISE EXCEPTION 'Comments can only be nested one level deep';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER comments_enforce_depth BEFORE INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_comment_depth();

-- ============ COMMENT LIKES ============
CREATE TABLE public.comment_likes (
  comment_id UUID NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, user_id)
);
GRANT SELECT ON public.comment_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.comment_likes TO authenticated;
GRANT ALL ON public.comment_likes TO service_role;
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comment likes visible" ON public.comment_likes FOR SELECT USING (true);
CREATE POLICY "Users like comments as themselves" ON public.comment_likes
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users remove own comment likes" ON public.comment_likes
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ============ FOLLOWS ============
CREATE TABLE public.follows (
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CONSTRAINT follows_not_self CHECK (follower_id <> following_id)
);
GRANT SELECT ON public.follows TO anon;
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Follows visible to everyone" ON public.follows FOR SELECT USING (true);
CREATE POLICY "Users create own follows" ON public.follows
  FOR INSERT TO authenticated WITH CHECK (follower_id = auth.uid());
CREATE POLICY "Users remove own follows" ON public.follows
  FOR DELETE TO authenticated USING (follower_id = auth.uid());

CREATE INDEX follows_following_idx ON public.follows (following_id);

-- ============ SAVED POSTS ============
CREATE TABLE public.saved_posts (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, post_id)
);
GRANT SELECT, INSERT, DELETE ON public.saved_posts TO authenticated;
GRANT ALL ON public.saved_posts TO service_role;
ALTER TABLE public.saved_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own saved posts" ON public.saved_posts
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users save posts" ON public.saved_posts
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users unsave posts" ON public.saved_posts
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ============ REPORTS ============
CREATE TABLE public.post_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status public.report_status NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (post_id, reporter_id)
);
GRANT SELECT, INSERT ON public.post_reports TO authenticated;
GRANT ALL ON public.post_reports TO service_role;
ALTER TABLE public.post_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reporter sees own report" ON public.post_reports
  FOR SELECT TO authenticated USING (reporter_id = auth.uid());
CREATE POLICY "Users report posts as themselves" ON public.post_reports
  FOR INSERT TO authenticated WITH CHECK (reporter_id = auth.uid());

CREATE TABLE public.comment_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status public.report_status NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (comment_id, reporter_id)
);
GRANT SELECT, INSERT ON public.comment_reports TO authenticated;
GRANT ALL ON public.comment_reports TO service_role;
ALTER TABLE public.comment_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reporter sees own comment report" ON public.comment_reports
  FOR SELECT TO authenticated USING (reporter_id = auth.uid());
CREATE POLICY "Users report comments as themselves" ON public.comment_reports
  FOR INSERT TO authenticated WITH CHECK (reporter_id = auth.uid());

-- ============ COUNT TRIGGERS ============
CREATE OR REPLACE FUNCTION public.posts_like_count_trg()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;
REVOKE EXECUTE ON FUNCTION public.posts_like_count_trg() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER post_likes_count_trg
  AFTER INSERT OR DELETE ON public.post_likes
  FOR EACH ROW EXECUTE FUNCTION public.posts_like_count_trg();

CREATE OR REPLACE FUNCTION public.posts_comment_count_trg()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts SET comments_count = GREATEST(comments_count - 1, 0) WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;
REVOKE EXECUTE ON FUNCTION public.posts_comment_count_trg() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER post_comments_count_trg
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.posts_comment_count_trg();

CREATE OR REPLACE FUNCTION public.comment_like_count_trg()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.comments SET likes_count = likes_count + 1 WHERE id = NEW.comment_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.comments SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.comment_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;
REVOKE EXECUTE ON FUNCTION public.comment_like_count_trg() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER comment_likes_count_trg
  AFTER INSERT OR DELETE ON public.comment_likes
  FOR EACH ROW EXECUTE FUNCTION public.comment_like_count_trg();

-- ============ NOTIFICATION TRIGGERS ============
CREATE OR REPLACE FUNCTION public.notify_on_post_like()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  target_user UUID;
  liker_name TEXT;
BEGIN
  SELECT author_id INTO target_user FROM public.posts WHERE id = NEW.post_id;
  IF target_user IS NULL OR target_user = NEW.user_id THEN RETURN NEW; END IF;
  SELECT full_name INTO liker_name FROM public.profiles WHERE id = NEW.user_id;
  INSERT INTO public.notifications(user_id, kind, title, body, link)
  VALUES (target_user, 'post.liked', 'New like on your post',
    COALESCE(NULLIF(liker_name,''),'Someone') || ' liked your post',
    '/feed?post=' || NEW.post_id::text);
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.notify_on_post_like() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_post_like_trg AFTER INSERT ON public.post_likes
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_post_like();

CREATE OR REPLACE FUNCTION public.notify_on_comment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  post_author UUID;
  parent_author UUID;
  commenter_name TEXT;
BEGIN
  SELECT author_id INTO post_author FROM public.posts WHERE id = NEW.post_id;
  SELECT full_name INTO commenter_name FROM public.profiles WHERE id = NEW.author_id;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT author_id INTO parent_author FROM public.comments WHERE id = NEW.parent_id;
    IF parent_author IS NOT NULL AND parent_author <> NEW.author_id THEN
      INSERT INTO public.notifications(user_id, kind, title, body, link)
      VALUES (parent_author, 'comment.reply', 'New reply to your comment',
        COALESCE(NULLIF(commenter_name,''),'Someone') || ' replied to you',
        '/feed?post=' || NEW.post_id::text);
    END IF;
  END IF;
  IF post_author IS NOT NULL AND post_author <> NEW.author_id
     AND (NEW.parent_id IS NULL OR post_author <> COALESCE(parent_author, NEW.author_id)) THEN
    INSERT INTO public.notifications(user_id, kind, title, body, link)
    VALUES (post_author, 'post.commented', 'New comment on your post',
      COALESCE(NULLIF(commenter_name,''),'Someone') || ' commented on your post',
      '/feed?post=' || NEW.post_id::text);
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.notify_on_comment() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_on_comment_trg AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_comment();

CREATE OR REPLACE FUNCTION public.notify_on_follow()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE follower_name TEXT;
BEGIN
  SELECT full_name INTO follower_name FROM public.profiles WHERE id = NEW.follower_id;
  INSERT INTO public.notifications(user_id, kind, title, body, link)
  VALUES (NEW.following_id, 'follow.new', 'New follower',
    COALESCE(NULLIF(follower_name,''),'Someone') || ' followed you',
    '/profile');
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.notify_on_follow() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_on_follow_trg AFTER INSERT ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_follow();

-- ============ AUTO-POSTS ============
CREATE OR REPLACE FUNCTION public.autopost_project_created()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.posts(author_id, kind, content, project_id)
  VALUES (NEW.owner_id, 'project', 'Just launched a new project: ' || NEW.title, NEW.id);
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.autopost_project_created() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER autopost_project_created_trg AFTER INSERT ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.autopost_project_created();

CREATE OR REPLACE FUNCTION public.autopost_project_completed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'Completed' AND (OLD.status IS DISTINCT FROM 'Completed') THEN
    INSERT INTO public.posts(author_id, kind, content, project_id)
    VALUES (NEW.owner_id, 'project_completed',
      'Wrapped up "' || NEW.title || '" with the team. Proud of what we shipped!',
      NEW.id);
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.autopost_project_completed() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER autopost_project_completed_trg AFTER UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.autopost_project_completed();

CREATE OR REPLACE FUNCTION public.autopost_achievement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.posts(author_id, kind, content, achievement_id)
  VALUES (NEW.user_id, 'achievement',
    'New badge unlocked: ' || NEW.title || ' — ' || NEW.description,
    NEW.id);
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.autopost_achievement() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER autopost_achievement_trg AFTER INSERT ON public.achievements
  FOR EACH ROW EXECUTE FUNCTION public.autopost_achievement();

-- ============ FOLLOWER COUNTS VIEW HELPERS ============
CREATE OR REPLACE FUNCTION public.count_followers(_user_id UUID)
RETURNS INT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*)::INT FROM public.follows WHERE following_id = _user_id;
$$;
CREATE OR REPLACE FUNCTION public.count_following(_user_id UUID)
RETURNS INT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*)::INT FROM public.follows WHERE follower_id = _user_id;
$$;
REVOKE EXECUTE ON FUNCTION public.count_followers(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.count_following(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.count_followers(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_following(UUID) TO anon, authenticated;

-- ============ STORAGE POLICIES for post-media ============
CREATE POLICY "Post media readable by everyone" ON storage.objects
  FOR SELECT USING (bucket_id = 'post-media');
CREATE POLICY "Users upload post media to own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'post-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own post media" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'post-media' AND (storage.foldername(name))[1] = auth.uid()::text);
