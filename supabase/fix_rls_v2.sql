-- ============================================================
-- Fix v2: trigger tolerante a falhas + política aberta
-- Execute no Supabase → SQL Editor
-- ============================================================

-- 1. Remove TODAS as políticas de INSERT em profiles e recria uma aberta
DROP POLICY IF EXISTS "profiles_insert_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_insert"       ON profiles;

CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (true);

-- 2. Trigger completamente tolerante: nunca bloqueia criação de usuário
CREATE OR REPLACE FUNCTION fn_handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_role user_role := 'user';
  v_name TEXT;
BEGIN
  -- Extrai role com segurança (ignora cast inválido)
  BEGIN
    IF NEW.raw_user_meta_data->>'role' IS NOT NULL AND
       NEW.raw_user_meta_data->>'role' != '' THEN
      v_role := (NEW.raw_user_meta_data->>'role')::user_role;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_role := 'user';
  END;

  -- Extrai nome com segurança
  v_name := COALESCE(
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), ''),
    split_part(NEW.email, '@', 1)
  );

  -- Insere perfil; se já existe, não faz nada
  BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (NEW.id, NEW.email, v_name, v_role)
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'fn_handle_new_user: % (user: %)', SQLERRM, NEW.id;
    -- NÃO propaga a exceção → criação do usuário prossegue normalmente
  END;

  RETURN NEW;
END;
$$;
