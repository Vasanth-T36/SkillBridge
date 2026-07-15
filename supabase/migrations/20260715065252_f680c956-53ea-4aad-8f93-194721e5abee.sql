
-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  bio TEXT DEFAULT '',
  college TEXT DEFAULT '',
  degree TEXT DEFAULT '',
  department TEXT DEFAULT '',
  year TEXT DEFAULT '',
  skills TEXT[] NOT NULL DEFAULT '{}',
  portfolio JSONB NOT NULL DEFAULT '{"github":"","linkedin":"","website":"","email":"","custom":[]}'::jsonb,
  credits INT NOT NULL DEFAULT 0,
  reputation INT NOT NULL DEFAULT 50,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can delete their own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)),
    NEW.raw_user_meta_data->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- ============ STORAGE POLICIES (avatars + project-media) ============
CREATE POLICY "Avatar images are publicly readable" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users can upload their own avatar" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can update their own avatar" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete their own avatar" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Project media readable by anyone" ON storage.objects FOR SELECT USING (bucket_id = 'project-media');
CREATE POLICY "Project media insert by owner" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'project-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Project media update by owner" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'project-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Project media delete by owner" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'project-media' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============ PROJECTS ============
CREATE TYPE public.project_status AS ENUM ('Open','In Progress','Completed');
CREATE TYPE public.project_difficulty AS ENUM ('Beginner','Intermediate','Advanced');

CREATE TABLE public.projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Other',
  skills TEXT[] NOT NULL DEFAULT '{}',
  tech_stack TEXT[] NOT NULL DEFAULT '{}',
  roles TEXT[] NOT NULL DEFAULT '{}',
  team_size INT NOT NULL DEFAULT 1,
  duration TEXT NOT NULL DEFAULT '',
  difficulty public.project_difficulty NOT NULL DEFAULT 'Intermediate',
  credits INT NOT NULL DEFAULT 0,
  status public.project_status NOT NULL DEFAULT 'Open',
  cover_image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Projects are viewable by everyone" ON public.projects FOR SELECT USING (true);
CREATE POLICY "Users can create their own projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can update their projects" ON public.projects FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can delete their projects" ON public.projects FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX projects_owner_idx ON public.projects(owner_id);
CREATE INDEX projects_status_idx ON public.projects(status);
CREATE INDEX projects_category_idx ON public.projects(category);
CREATE INDEX projects_created_idx ON public.projects(created_at DESC);
CREATE INDEX projects_skills_idx ON public.projects USING GIN(skills);
CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.project_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INT NOT NULL DEFAULT 0,
  kind TEXT NOT NULL DEFAULT 'file',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.project_attachments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_attachments TO authenticated;
GRANT ALL ON public.project_attachments TO service_role;
ALTER TABLE public.project_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Attachments are viewable by everyone" ON public.project_attachments FOR SELECT USING (true);
CREATE POLICY "Owners insert attachments" ON public.project_attachments FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners update attachments" ON public.project_attachments FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners delete attachments" ON public.project_attachments FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX project_attachments_project_idx ON public.project_attachments(project_id);

ALTER TABLE public.projects ADD CONSTRAINT projects_owner_profile_fkey FOREIGN KEY (owner_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.project_attachments ADD CONSTRAINT project_attachments_owner_profile_fkey FOREIGN KEY (owner_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- ============ APPLICATIONS ============
CREATE TYPE public.application_status AS ENUM ('Pending','Accepted','Rejected','Withdrawn');

CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  applicant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  proposal TEXT NOT NULL DEFAULT '',
  status public.application_status NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT applications_unique_per_project UNIQUE (project_id, applicant_id),
  CONSTRAINT applications_not_self CHECK (applicant_id <> owner_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.applications TO authenticated;
GRANT ALL ON public.applications TO service_role;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Applicant or owner can view" ON public.applications
  FOR SELECT TO authenticated USING (auth.uid() = applicant_id OR auth.uid() = owner_id);
CREATE POLICY "Applicants can apply" ON public.applications
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = applicant_id);
CREATE POLICY "Applicant can update own" ON public.applications
  FOR UPDATE TO authenticated USING (auth.uid() = applicant_id) WITH CHECK (auth.uid() = applicant_id);
CREATE POLICY "Owner can respond" ON public.applications
  FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Applicant or owner can delete" ON public.applications
  FOR DELETE TO authenticated USING (auth.uid() = applicant_id OR auth.uid() = owner_id);

CREATE INDEX applications_project_idx ON public.applications(project_id);
CREATE INDEX applications_applicant_idx ON public.applications(applicant_id);
CREATE INDEX applications_owner_idx ON public.applications(owner_id);
CREATE TRIGGER applications_set_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.applications_validate()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p_owner UUID;
  p_status public.project_status;
  p_team_size INT;
  accepted_count INT;
BEGIN
  SELECT owner_id, status, team_size INTO p_owner, p_status, p_team_size
  FROM public.projects WHERE id = NEW.project_id;
  IF p_owner IS NULL THEN
    RAISE EXCEPTION 'Project not found';
  END IF;
  NEW.owner_id := p_owner;
  IF NEW.applicant_id = p_owner THEN
    RAISE EXCEPTION 'You cannot apply to your own project';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF p_status <> 'Open' THEN
      RAISE EXCEPTION 'This project is not accepting applications';
    END IF;
    SELECT COUNT(*) INTO accepted_count FROM public.applications
      WHERE project_id = NEW.project_id AND status = 'Accepted';
    IF accepted_count >= p_team_size THEN
      RAISE EXCEPTION 'This project team is already full';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.applications_validate() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER applications_validate_trg BEFORE INSERT OR UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.applications_validate();

-- ============ PROJECT MEMBERS ============
CREATE TABLE public.project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'Member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id)
);
GRANT SELECT ON public.project_members TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_members TO authenticated;
GRANT ALL ON public.project_members TO service_role;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members visible to everyone" ON public.project_members FOR SELECT USING (true);
CREATE POLICY "Owner manages members" ON public.project_members
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid()));
CREATE POLICY "Members can leave" ON public.project_members
  FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE INDEX project_members_project_idx ON public.project_members(project_id);
CREATE INDEX project_members_user_idx ON public.project_members(user_id);

CREATE OR REPLACE FUNCTION public.applications_after_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  accepted_count INT;
  p_team_size INT;
BEGIN
  IF NEW.status = 'Accepted' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'Accepted') THEN
    INSERT INTO public.project_members (project_id, user_id, role)
      VALUES (NEW.project_id, NEW.applicant_id, 'Member')
      ON CONFLICT DO NOTHING;
    SELECT team_size INTO p_team_size FROM public.projects WHERE id = NEW.project_id;
    SELECT COUNT(*) INTO accepted_count FROM public.applications
      WHERE project_id = NEW.project_id AND status = 'Accepted';
    IF accepted_count >= p_team_size THEN
      UPDATE public.projects SET status = 'In Progress'
        WHERE id = NEW.project_id AND status = 'Open';
    END IF;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'Accepted' AND NEW.status <> 'Accepted' THEN
    DELETE FROM public.project_members
      WHERE project_id = NEW.project_id AND user_id = NEW.applicant_id;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.applications_after_change() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER applications_after_change_trg AFTER INSERT OR UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.applications_after_change();

-- ============ NOTIFICATIONS ============
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own notifications" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own notifications" ON public.notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX notifications_user_idx ON public.notifications(user_id, read, created_at DESC);

CREATE OR REPLACE FUNCTION public.notify_on_application()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  project_title TEXT;
  applicant_name TEXT;
BEGIN
  SELECT title INTO project_title FROM public.projects WHERE id = NEW.project_id;
  SELECT full_name INTO applicant_name FROM public.profiles WHERE id = NEW.applicant_id;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, kind, title, body, link)
    VALUES (NEW.owner_id, 'application.new',
      'New application',
      COALESCE(NULLIF(applicant_name,''),'Someone') || ' applied to "' || COALESCE(project_title,'your project') || '"',
      '/projects/' || NEW.project_id::text);
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.status = 'Accepted' THEN
      INSERT INTO public.notifications (user_id, kind, title, body, link)
      VALUES (NEW.applicant_id, 'application.accepted', 'Application accepted 🎉',
        'You were accepted to "' || COALESCE(project_title,'a project') || '"',
        '/projects/' || NEW.project_id::text);
    ELSIF NEW.status = 'Rejected' THEN
      INSERT INTO public.notifications (user_id, kind, title, body, link)
      VALUES (NEW.applicant_id, 'application.rejected', 'Application update',
        'Your application to "' || COALESCE(project_title,'a project') || '" was not accepted this time',
        '/projects/' || NEW.project_id::text);
    ELSIF NEW.status = 'Withdrawn' THEN
      INSERT INTO public.notifications (user_id, kind, title, body, link)
      VALUES (NEW.owner_id, 'application.withdrawn', 'Application withdrawn',
        COALESCE(NULLIF(applicant_name,''),'An applicant') || ' withdrew from "' || COALESCE(project_title,'your project') || '"',
        '/projects/' || NEW.project_id::text);
    END IF;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.notify_on_application() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_on_application_trg AFTER INSERT OR UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_application();
