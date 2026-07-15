
REVOKE EXECUTE ON FUNCTION public.is_project_teammate(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_project_owner(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_workspace_activity() FROM PUBLIC, anon, authenticated;
