-- ================================================================
-- FAME ERP — Security Hardening + User Creation Fix (definitivo)
-- Execute COMPLETO no Supabase → SQL Editor
-- ================================================================

-- ----------------------------------------------------------------
-- ETAPA 1: Corrige "Database error saving new user"
--
-- O trigger fn_handle_new_user roda como role `supabase_auth_admin`
-- (não como postgres). Precisamos dar permissão explícita a essa role.
-- ----------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT INSERT, SELECT ON public.profiles TO supabase_auth_admin;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO supabase_auth_admin;

-- ----------------------------------------------------------------
-- ETAPA 2: Recria trigger robusto com search_path correto
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_role  user_role := 'user';
  v_name  TEXT;
BEGIN
  -- extração segura do role (ignora cast inválido)
  BEGIN
    IF (NEW.raw_user_meta_data->>'role') IS NOT NULL AND
       (NEW.raw_user_meta_data->>'role') <> '' THEN
      v_role := (NEW.raw_user_meta_data->>'role')::user_role;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_role := 'user';
  END;

  v_name := COALESCE(
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), ''),
    split_part(NEW.email, '@', 1)
  );

  INSERT INTO public.profiles (id, email, full_name, role, active)
  VALUES (NEW.id, NEW.email, v_name, v_role, true)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- nunca bloqueia o signup, mesmo que o INSERT falhe
  RAISE WARNING 'fn_handle_new_user: % (uid: %)', SQLERRM, NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_auth_user_created ON auth.users;
CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION fn_handle_new_user();

-- ----------------------------------------------------------------
-- ETAPA 3: RLS — todos os usuários autenticados têm acesso total
-- (sistema de uso interno; sem distinção de papéis no frontend)
-- ----------------------------------------------------------------

-- profiles
DROP POLICY IF EXISTS "profiles_select_own"   ON profiles;
DROP POLICY IF EXISTS "profiles_insert_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_insert"       ON profiles;
DROP POLICY IF EXISTS "profiles_update_own"   ON profiles;
DROP POLICY IF EXISTS "profiles_delete_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_all"          ON profiles;

CREATE POLICY "profiles_all" ON profiles
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- suppliers
DROP POLICY IF EXISTS "suppliers_select_auth"  ON suppliers;
DROP POLICY IF EXISTS "suppliers_insert_admin" ON suppliers;
DROP POLICY IF EXISTS "suppliers_update_admin" ON suppliers;
DROP POLICY IF EXISTS "suppliers_delete_admin" ON suppliers;
DROP POLICY IF EXISTS "suppliers_all"          ON suppliers;

CREATE POLICY "suppliers_all" ON suppliers
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- products
DROP POLICY IF EXISTS "products_select_auth"  ON products;
DROP POLICY IF EXISTS "products_insert_admin" ON products;
DROP POLICY IF EXISTS "products_update_admin" ON products;
DROP POLICY IF EXISTS "products_delete_admin" ON products;
DROP POLICY IF EXISTS "products_all"          ON products;

CREATE POLICY "products_all" ON products
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- stock_movements
DROP POLICY IF EXISTS "stock_select_auth"  ON stock_movements;
DROP POLICY IF EXISTS "stock_insert_auth"  ON stock_movements;
DROP POLICY IF EXISTS "stock_update_admin" ON stock_movements;
DROP POLICY IF EXISTS "stock_delete_admin" ON stock_movements;
DROP POLICY IF EXISTS "stock_all"          ON stock_movements;

CREATE POLICY "stock_all" ON stock_movements
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- sales
DROP POLICY IF EXISTS "sales_select_auth"  ON sales;
DROP POLICY IF EXISTS "sales_insert_auth"  ON sales;
DROP POLICY IF EXISTS "sales_update_admin" ON sales;
DROP POLICY IF EXISTS "sales_delete_admin" ON sales;
DROP POLICY IF EXISTS "sales_all"          ON sales;

CREATE POLICY "sales_all" ON sales
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- sale_items
DROP POLICY IF EXISTS "sale_items_select_auth"  ON sale_items;
DROP POLICY IF EXISTS "sale_items_insert_auth"  ON sale_items;
DROP POLICY IF EXISTS "sale_items_delete_admin" ON sale_items;
DROP POLICY IF EXISTS "sale_items_all"          ON sale_items;

CREATE POLICY "sale_items_all" ON sale_items
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- system_settings
DROP POLICY IF EXISTS "settings_select_auth"  ON system_settings;
DROP POLICY IF EXISTS "settings_update_admin" ON system_settings;
DROP POLICY IF EXISTS "settings_insert_admin" ON system_settings;
DROP POLICY IF EXISTS "settings_write"        ON system_settings;
DROP POLICY IF EXISTS "settings_all"          ON system_settings;

CREATE POLICY "settings_all" ON system_settings
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- audit_logs
DROP POLICY IF EXISTS "audit_select_admin" ON audit_logs;
DROP POLICY IF EXISTS "audit_insert_auth"  ON audit_logs;
DROP POLICY IF EXISTS "audit_all"          ON audit_logs;

CREATE POLICY "audit_all" ON audit_logs
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ----------------------------------------------------------------
-- ETAPA 4: Storage — corrige política de delete para autenticados
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "product_images_delete_admin" ON storage.objects;

CREATE POLICY "product_images_delete_auth" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'product-images' AND
    auth.role() = 'authenticated'
  );
