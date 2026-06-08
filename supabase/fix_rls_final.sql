-- ============================================================
-- Fix definitivo: remove trigger problemático + simplifica RLS
-- Todos os usuários autenticados têm acesso completo (uso interno)
-- Execute no Supabase → SQL Editor
-- ============================================================

-- 1. Remove o trigger que bloqueia o signup
DROP TRIGGER IF EXISTS trg_on_auth_user_created ON auth.users;

-- 2. Profiles — remove todas as políticas antigas e cria uma simples
DROP POLICY IF EXISTS "profiles_select_own"   ON profiles;
DROP POLICY IF EXISTS "profiles_insert_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_insert"       ON profiles;
DROP POLICY IF EXISTS "profiles_update_own"   ON profiles;
DROP POLICY IF EXISTS "profiles_delete_admin" ON profiles;

CREATE POLICY "profiles_all" ON profiles
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 3. Suppliers — remove políticas de admin e cria uma aberta
DROP POLICY IF EXISTS "suppliers_select_auth"  ON suppliers;
DROP POLICY IF EXISTS "suppliers_insert_admin" ON suppliers;
DROP POLICY IF EXISTS "suppliers_update_admin" ON suppliers;
DROP POLICY IF EXISTS "suppliers_delete_admin" ON suppliers;

CREATE POLICY "suppliers_all" ON suppliers
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 4. Products — idem
DROP POLICY IF EXISTS "products_select_auth"  ON products;
DROP POLICY IF EXISTS "products_insert_admin" ON products;
DROP POLICY IF EXISTS "products_update_admin" ON products;
DROP POLICY IF EXISTS "products_delete_admin" ON products;

CREATE POLICY "products_all" ON products
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 5. Stock movements — já era aberto para autenticados, mantém
-- (sem alteração necessária)

-- 6. Sales e sale_items — já eram abertos para autenticados
-- (sem alteração necessária)

-- 7. System settings — remove restrição de admin
DROP POLICY IF EXISTS "settings_update_admin" ON system_settings;
DROP POLICY IF EXISTS "settings_insert_admin" ON system_settings;

CREATE POLICY "settings_write" ON system_settings
  FOR ALL USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');
