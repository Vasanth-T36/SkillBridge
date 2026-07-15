
-- Membership helper (owner or accepted member)
CREATE OR REPLACE FUNCTION public.is_project_teammate(_project_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects p WHERE p.id = _project_id AND p.owner_id = _user_id
  ) OR EXISTS (
    SELECT 1 FROM public.project_members m WHERE m.project_id = _project_id AND m.user_id = _user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_project_owner(_project_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = _project_id AND p.owner_id = _user_id);
$$;

-- Enums
DO $$ BEGIN
  CREATE TYPE public.task_status AS ENUM ('Backlog','To Do','In Progress','Done');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.task_priority AS ENUM ('Low','Medium','High','Urgent');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ANNOUNCEMENTS
CREATE TABLE public.workspace_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspace_announcements TO authenticated;
GRANT ALL ON public.workspace_announcements TO service_role;
ALTER TABLE public.workspace_announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team can read announcements" ON public.workspace_announcements
  FOR SELECT TO authenticated USING (public.is_project_teammate(project_id, auth.uid()));
CREATE POLICY "owner can insert announcements" ON public.workspace_announcements
  FOR INSERT TO authenticated WITH CHECK (public.is_project_owner(project_id, auth.uid()) AND author_id = auth.uid());
CREATE POLICY "owner can update announcements" ON public.workspace_announcements
  FOR UPDATE TO authenticated USING (public.is_project_owner(project_id, auth.uid()));
CREATE POLICY "owner can delete announcements" ON public.workspace_announcements
  FOR DELETE TO authenticated USING (public.is_project_owner(project_id, auth.uid()));

-- MESSAGES
CREATE TABLE public.workspace_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.workspace_messages(project_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspace_messages TO authenticated;
GRANT ALL ON public.workspace_messages TO service_role;
ALTER TABLE public.workspace_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team can read messages" ON public.workspace_messages
  FOR SELECT TO authenticated USING (public.is_project_teammate(project_id, auth.uid()));
CREATE POLICY "team can send messages" ON public.workspace_messages
  FOR INSERT TO authenticated WITH CHECK (public.is_project_teammate(project_id, auth.uid()) AND author_id = auth.uid());
CREATE POLICY "author can delete own message" ON public.workspace_messages
  FOR DELETE TO authenticated USING (author_id = auth.uid() OR public.is_project_owner(project_id, auth.uid()));

-- TASKS
CREATE TABLE public.workspace_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  status public.task_status NOT NULL DEFAULT 'Backlog',
  priority public.task_priority NOT NULL DEFAULT 'Medium',
  due_date date,
  assignee_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  position double precision NOT NULL DEFAULT 1000,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.workspace_tasks(project_id, status, position);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspace_tasks TO authenticated;
GRANT ALL ON public.workspace_tasks TO service_role;
ALTER TABLE public.workspace_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team can read tasks" ON public.workspace_tasks
  FOR SELECT TO authenticated USING (public.is_project_teammate(project_id, auth.uid()));
CREATE POLICY "team can create tasks" ON public.workspace_tasks
  FOR INSERT TO authenticated WITH CHECK (public.is_project_teammate(project_id, auth.uid()) AND created_by = auth.uid());
CREATE POLICY "team can update tasks" ON public.workspace_tasks
  FOR UPDATE TO authenticated USING (public.is_project_teammate(project_id, auth.uid()));
CREATE POLICY "creator or owner can delete tasks" ON public.workspace_tasks
  FOR DELETE TO authenticated USING (created_by = auth.uid() OR public.is_project_owner(project_id, auth.uid()));

-- FILES
CREATE TABLE public.workspace_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_type text NOT NULL DEFAULT '',
  file_size bigint NOT NULL DEFAULT 0,
  storage_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.workspace_files(project_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspace_files TO authenticated;
GRANT ALL ON public.workspace_files TO service_role;
ALTER TABLE public.workspace_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team can read files" ON public.workspace_files
  FOR SELECT TO authenticated USING (public.is_project_teammate(project_id, auth.uid()));
CREATE POLICY "team can upload files" ON public.workspace_files
  FOR INSERT TO authenticated WITH CHECK (public.is_project_teammate(project_id, auth.uid()) AND uploaded_by = auth.uid());
CREATE POLICY "uploader or owner can delete files" ON public.workspace_files
  FOR DELETE TO authenticated USING (uploaded_by = auth.uid() OR public.is_project_owner(project_id, auth.uid()));

-- ACTIVITY
CREATE TABLE public.workspace_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  kind text NOT NULL,
  summary text NOT NULL,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.workspace_activity(project_id, created_at DESC);
GRANT SELECT, INSERT ON public.workspace_activity TO authenticated;
GRANT ALL ON public.workspace_activity TO service_role;
ALTER TABLE public.workspace_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team can read activity" ON public.workspace_activity
  FOR SELECT TO authenticated USING (public.is_project_teammate(project_id, auth.uid()));
CREATE POLICY "team can log activity" ON public.workspace_activity
  FOR INSERT TO authenticated WITH CHECK (public.is_project_teammate(project_id, auth.uid()) AND actor_id = auth.uid());

-- updated_at triggers
CREATE TRIGGER trg_ws_ann_updated BEFORE UPDATE ON public.workspace_announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_ws_tasks_updated BEFORE UPDATE ON public.workspace_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Activity auto-logger
CREATE OR REPLACE FUNCTION public.log_workspace_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p_id uuid;
  actor uuid;
  k text;
  s text;
  m jsonb := '{}'::jsonb;
BEGIN
  IF TG_TABLE_NAME = 'workspace_messages' THEN
    p_id := NEW.project_id; actor := NEW.author_id;
    k := 'message.sent'; s := 'sent a message';
  ELSIF TG_TABLE_NAME = 'workspace_announcements' THEN
    p_id := NEW.project_id; actor := NEW.author_id;
    IF TG_OP = 'INSERT' THEN k := 'announcement.created'; s := 'posted "' || NEW.title || '"';
    ELSE k := 'announcement.updated'; s := 'updated "' || NEW.title || '"'; END IF;
  ELSIF TG_TABLE_NAME = 'workspace_files' THEN
    p_id := NEW.project_id; actor := NEW.uploaded_by;
    k := 'file.uploaded'; s := 'uploaded ' || NEW.file_name;
    m := jsonb_build_object('file_id', NEW.id, 'file_name', NEW.file_name);
  ELSIF TG_TABLE_NAME = 'workspace_tasks' THEN
    p_id := NEW.project_id;
    actor := COALESCE(auth.uid(), NEW.created_by);
    IF TG_OP = 'INSERT' THEN
      k := 'task.created'; s := 'created task "' || NEW.title || '"';
    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
      k := 'task.moved'; s := 'moved "' || NEW.title || '" to ' || NEW.status::text;
      m := jsonb_build_object('from', OLD.status, 'to', NEW.status);
    ELSIF OLD.assignee_id IS DISTINCT FROM NEW.assignee_id THEN
      k := 'task.assigned'; s := 'reassigned "' || NEW.title || '"';
    ELSE
      RETURN NEW;
    END IF;
    m := m || jsonb_build_object('task_id', NEW.id);
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.workspace_activity (project_id, actor_id, kind, summary, meta)
  VALUES (p_id, actor, k, s, m);
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_ws_msg_activity AFTER INSERT ON public.workspace_messages
  FOR EACH ROW EXECUTE FUNCTION public.log_workspace_activity();
CREATE TRIGGER trg_ws_ann_activity AFTER INSERT OR UPDATE ON public.workspace_announcements
  FOR EACH ROW EXECUTE FUNCTION public.log_workspace_activity();
CREATE TRIGGER trg_ws_file_activity AFTER INSERT ON public.workspace_files
  FOR EACH ROW EXECUTE FUNCTION public.log_workspace_activity();
CREATE TRIGGER trg_ws_task_activity AFTER INSERT OR UPDATE ON public.workspace_tasks
  FOR EACH ROW EXECUTE FUNCTION public.log_workspace_activity();

-- Realtime
ALTER TABLE public.workspace_messages REPLICA IDENTITY FULL;
ALTER TABLE public.workspace_tasks REPLICA IDENTITY FULL;
ALTER TABLE public.workspace_activity REPLICA IDENTITY FULL;
ALTER TABLE public.workspace_announcements REPLICA IDENTITY FULL;
ALTER TABLE public.workspace_files REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.workspace_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.workspace_tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.workspace_activity;
ALTER PUBLICATION supabase_realtime ADD TABLE public.workspace_announcements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.workspace_files;
