
REVOKE EXECUTE ON FUNCTION public.complete_project(UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.submit_review(UUID,UUID,INT,TEXT,TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_project(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_review(UUID,UUID,INT,TEXT,TEXT[]) TO authenticated;
