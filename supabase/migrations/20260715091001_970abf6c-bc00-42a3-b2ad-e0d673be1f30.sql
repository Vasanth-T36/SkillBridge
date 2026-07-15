
CREATE OR REPLACE FUNCTION public.enforce_comment_depth()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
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

CREATE OR REPLACE FUNCTION public.count_followers(_user_id UUID)
RETURNS INT LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT COUNT(*)::INT FROM public.follows WHERE following_id = _user_id;
$$;
CREATE OR REPLACE FUNCTION public.count_following(_user_id UUID)
RETURNS INT LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT COUNT(*)::INT FROM public.follows WHERE follower_id = _user_id;
$$;
