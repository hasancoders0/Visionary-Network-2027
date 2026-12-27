-- Historical migrations reference gen_random_uuid() as a column default.
-- PostgreSQL 10 may lack pgcrypto. Install a temporary, fail-closed
-- placeholder only when the function is unavailable. No IDs are generated
-- by this function. The final migration removes the defaults and placeholder.
DO $migration$
BEGIN
  IF to_regprocedure('gen_random_uuid()') IS NULL THEN
    EXECUTE $definition$
      CREATE FUNCTION public.gen_random_uuid() RETURNS uuid
      LANGUAGE plpgsql VOLATILE AS $body$
      BEGIN
        RAISE EXCEPTION 'Temporary migration placeholder: supply UUIDs in the application';
      END;
      $body$
    $definition$;
    COMMENT ON FUNCTION public.gen_random_uuid() IS 'vnet temporary legacy UUID migration placeholder';
  END IF;
END;
$migration$;
