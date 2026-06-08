-- ============================================================
-- Fix: permite o trigger fn_handle_new_user criar perfis
-- durante o signup (sem contexto de auth.uid())
-- Execute no Supabase → SQL Editor
-- ============================================================

-- 1. Corrige a política de INSERT na tabela profiles
DROP POLICY IF EXISTS "profiles_insert_admin" ON profiles;

CREATE POLICY "profiles_insert" ON profiles FOR INSERT
  WITH CHECK (
    auth.uid() IS NULL               -- trigger de signup (sem contexto de auth)
    OR id = auth.uid()               -- usuário criando o próprio perfil
    OR auth.role() = 'authenticated' -- usuário autenticado criando outros perfis
  );

-- 2. Torna o trigger mais robusto (NULLIF previne cast de string vazia)
CREATE OR REPLACE FUNCTION fn_handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'role', '')::user_role,
      'user'::user_role
    )
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
