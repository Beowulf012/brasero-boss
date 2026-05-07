GRANT USAGE ON SCHEMA private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_staff(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_super_admin(uuid) TO anon, authenticated;