
CREATE OR REPLACE FUNCTION public.profile_search_doc(_full_name TEXT, _bio TEXT, _college TEXT, _department TEXT, _skills TEXT[])
RETURNS tsvector LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT to_tsvector('simple',
    coalesce(_full_name,'') || ' ' || coalesce(_bio,'') || ' ' ||
    coalesce(_college,'') || ' ' || coalesce(_department,'') || ' ' ||
    coalesce(array_to_string(_skills,' '),''))
$$;
CREATE OR REPLACE FUNCTION public.project_search_doc(_title TEXT, _summary TEXT, _description TEXT, _category TEXT, _skills TEXT[], _tech TEXT[])
RETURNS tsvector LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT to_tsvector('simple',
    coalesce(_title,'') || ' ' || coalesce(_summary,'') || ' ' ||
    coalesce(_description,'') || ' ' || coalesce(_category,'') || ' ' ||
    coalesce(array_to_string(_skills,' '),'') || ' ' || coalesce(array_to_string(_tech,' '),''))
$$;
CREATE OR REPLACE FUNCTION public.post_search_doc(_content TEXT)
RETURNS tsvector LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT to_tsvector('simple', coalesce(_content,''))
$$;
CREATE OR REPLACE FUNCTION public.achievement_search_doc(_title TEXT, _description TEXT)
RETURNS tsvector LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT to_tsvector('simple', coalesce(_title,'') || ' ' || coalesce(_description,''))
$$;

CREATE INDEX profiles_fts_idx ON public.profiles USING GIN (public.profile_search_doc(full_name, bio, college, department, skills));
CREATE INDEX projects_fts_idx ON public.projects USING GIN (public.project_search_doc(title, summary, description, category, skills, tech_stack));
CREATE INDEX posts_fts_idx ON public.posts USING GIN (public.post_search_doc(content)) WHERE is_deleted = false AND visibility = 'public';
CREATE INDEX achievements_fts_idx ON public.achievements USING GIN (public.achievement_search_doc(title, description));

CREATE INDEX profiles_name_trgm_idx ON public.profiles USING GIN (full_name gin_trgm_ops);
CREATE INDEX profiles_college_trgm_idx ON public.profiles USING GIN (college gin_trgm_ops);
CREATE INDEX profiles_skills_gin_idx ON public.profiles USING GIN (skills);
CREATE INDEX profiles_reputation_idx ON public.profiles (reputation DESC);
CREATE INDEX profiles_credits_idx ON public.profiles (credits DESC);
CREATE INDEX projects_title_trgm_idx ON public.projects USING GIN (title gin_trgm_ops);
CREATE INDEX projects_tech_gin_idx ON public.projects USING GIN (tech_stack);
CREATE INDEX posts_content_trgm_idx ON public.posts USING GIN (content gin_trgm_ops) WHERE is_deleted = false AND visibility = 'public';
CREATE INDEX achievements_title_trgm_idx ON public.achievements USING GIN (title gin_trgm_ops);
