-- ============================================================
-- FAME ERP - Schema Completo
-- ============================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE user_role AS ENUM ('admin', 'user');
CREATE TYPE stock_movement_type AS ENUM ('purchase', 'sale', 'adjustment', 'loss', 'return');
CREATE TYPE product_status AS ENUM ('active', 'inactive');

-- ============================================================
-- TABELA: profiles
-- Estende o auth.users do Supabase Auth
-- ============================================================
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  full_name   TEXT NOT NULL,
  role        user_role NOT NULL DEFAULT 'user',
  avatar_url  TEXT,
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_active ON profiles(active);

-- ============================================================
-- TABELA: suppliers (Sources)
-- ============================================================
CREATE TABLE suppliers (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name         TEXT NOT NULL,
  company_name TEXT,
  document     TEXT,
  email        TEXT,
  phone        TEXT,
  address      TEXT,
  city         TEXT,
  country      TEXT DEFAULT 'EUA',
  notes        TEXT,
  active       BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_suppliers_active ON suppliers(active);
CREATE INDEX idx_suppliers_name ON suppliers(name);

-- ============================================================
-- TABELA: products
-- ============================================================
CREATE TABLE products (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code           TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  description    TEXT,
  category       TEXT,
  supplier_id    UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  image_url      TEXT,
  cost_usd       NUMERIC(10,2) NOT NULL DEFAULT 0,
  markup         NUMERIC(5,2)  NOT NULL DEFAULT 2.0,
  price_usd      NUMERIC(10,2) NOT NULL GENERATED ALWAYS AS (cost_usd * markup) STORED,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  min_stock      INTEGER NOT NULL DEFAULT 5,
  status         product_status NOT NULL DEFAULT 'active',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT products_cost_positive   CHECK (cost_usd >= 0),
  CONSTRAINT products_markup_positive CHECK (markup > 0),
  CONSTRAINT products_stock_positive  CHECK (stock_quantity >= 0),
  CONSTRAINT products_min_stock_pos   CHECK (min_stock >= 0)
);

CREATE INDEX idx_products_supplier  ON products(supplier_id);
CREATE INDEX idx_products_status    ON products(status);
CREATE INDEX idx_products_code      ON products(code);
CREATE INDEX idx_products_category  ON products(category);
CREATE INDEX idx_products_low_stock ON products(stock_quantity, min_stock);

-- ============================================================
-- TABELA: stock_movements
-- ============================================================
CREATE TABLE stock_movements (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity    INTEGER NOT NULL,
  type        stock_movement_type NOT NULL,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  sale_id     UUID,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT stock_movements_qty_nonzero CHECK (quantity != 0)
);

CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_user    ON stock_movements(user_id);
CREATE INDEX idx_stock_movements_type    ON stock_movements(type);
CREATE INDEX idx_stock_movements_date    ON stock_movements(created_at DESC);
CREATE INDEX idx_stock_movements_sale    ON stock_movements(sale_id);

-- ============================================================
-- TABELA: sales
-- ============================================================
CREATE TABLE sales (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sale_number         TEXT NOT NULL UNIQUE,
  sale_date           DATE NOT NULL DEFAULT CURRENT_DATE,
  seller_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  partner_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  client_name         TEXT,
  exchange_rate       NUMERIC(8,4) NOT NULL,
  total_usd           NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_brl           NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax_rate            NUMERIC(5,2)  NOT NULL DEFAULT 0,
  profit_split_a      NUMERIC(5,4)  NOT NULL DEFAULT 0.70,
  partner_profit_usd  NUMERIC(10,2) NOT NULL DEFAULT 0,
  seller_profit_usd   NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT sales_exchange_positive    CHECK (exchange_rate > 0),
  CONSTRAINT sales_total_usd_positive   CHECK (total_usd >= 0),
  CONSTRAINT sales_split_valid          CHECK (profit_split_a BETWEEN 0 AND 1),
  CONSTRAINT sales_tax_valid            CHECK (tax_rate BETWEEN 0 AND 100)
);

CREATE INDEX idx_sales_seller    ON sales(seller_id);
CREATE INDEX idx_sales_partner   ON sales(partner_id);
CREATE INDEX idx_sales_date      ON sales(sale_date DESC);
CREATE INDEX idx_sales_number    ON sales(sale_number);
CREATE INDEX idx_sales_created   ON sales(created_at DESC);

-- ============================================================
-- TABELA: sale_items
-- ============================================================
CREATE TABLE sale_items (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sale_id        UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id     UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity       INTEGER NOT NULL DEFAULT 1,
  unit_price_usd NUMERIC(10,2) NOT NULL,
  cost_usd       NUMERIC(10,2) NOT NULL,
  total_usd      NUMERIC(10,2) NOT NULL GENERATED ALWAYS AS (quantity * unit_price_usd) STORED,
  total_brl      NUMERIC(12,2) NOT NULL,
  profit_usd     NUMERIC(10,2) NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT sale_items_qty_positive   CHECK (quantity > 0),
  CONSTRAINT sale_items_price_positive CHECK (unit_price_usd >= 0)
);

CREATE INDEX idx_sale_items_sale    ON sale_items(sale_id);
CREATE INDEX idx_sale_items_product ON sale_items(product_id);

-- FK de stock_movements -> sales (adicionada após criação das duas tabelas)
ALTER TABLE stock_movements
  ADD CONSTRAINT fk_stock_movements_sale
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL;

-- ============================================================
-- TABELA: system_settings
-- ============================================================
CREATE TABLE system_settings (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key         TEXT NOT NULL UNIQUE,
  value       TEXT NOT NULL,
  description TEXT,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Valores padrão
INSERT INTO system_settings (key, value, description) VALUES
  ('tax_rate',          '15.0',   'Percentual de impostos estimados sobre o lucro (%)'),
  ('profit_split_a',    '0.70',   'Percentual do lucro destinado ao parceiro (0-1)'),
  ('default_min_stock', '5',      'Estoque mínimo padrão para novos produtos'),
  ('fallback_usd_brl',  '5.50',   'Cotação manual de fallback USD/BRL'),
  ('company_name',      'FAME Joias', 'Nome da empresa'),
  ('default_markup',    '2.5',    'Markup padrão para novos produtos');

-- ============================================================
-- TABELA: audit_logs
-- ============================================================
CREATE TABLE audit_logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action      TEXT NOT NULL,
  table_name  TEXT NOT NULL,
  record_id   UUID,
  old_data    JSONB,
  new_data    JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user   ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_table  ON audit_logs(table_name);
CREATE INDEX idx_audit_logs_date   ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_record ON audit_logs(record_id);

-- ============================================================
-- FUNÇÃO: atualiza estoque ao registrar movimentação
-- ============================================================
CREATE OR REPLACE FUNCTION fn_update_stock_on_movement()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_delta INTEGER;
BEGIN
  -- Entradas (purchase, return, adjustment positivo)
  -- Saídas  (sale, loss, adjustment negativo)
  v_delta := NEW.quantity; -- já vem positivo ou negativo

  UPDATE products
  SET stock_quantity = stock_quantity + v_delta
  WHERE id = NEW.product_id;

  -- Impede estoque negativo
  IF (SELECT stock_quantity FROM products WHERE id = NEW.product_id) < 0 THEN
    RAISE EXCEPTION 'Estoque insuficiente para o produto %', NEW.product_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_update_stock
  AFTER INSERT ON stock_movements
  FOR EACH ROW EXECUTE FUNCTION fn_update_stock_on_movement();

-- ============================================================
-- FUNÇÃO: gera sale_number sequencial
-- ============================================================
CREATE SEQUENCE IF NOT EXISTS sale_number_seq START 1000;

CREATE OR REPLACE FUNCTION fn_generate_sale_number()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.sale_number IS NULL OR NEW.sale_number = '' THEN
    NEW.sale_number := 'VND-' || LPAD(nextval('sale_number_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_generate_sale_number
  BEFORE INSERT ON sales
  FOR EACH ROW EXECUTE FUNCTION fn_generate_sale_number();

-- ============================================================
-- FUNÇÃO: cria perfil automaticamente após signup
-- ============================================================
CREATE OR REPLACE FUNCTION fn_handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'user')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION fn_handle_new_user();

-- ============================================================
-- FUNÇÃO: atualiza updated_at em system_settings
-- ============================================================
CREATE OR REPLACE FUNCTION fn_touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_settings_updated_at
  BEFORE UPDATE ON system_settings
  FOR EACH ROW EXECUTE FUNCTION fn_touch_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Habilita RLS
ALTER TABLE profiles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE products       ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales          ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs     ENABLE ROW LEVEL SECURITY;

-- Helper: retorna o papel do usuário logado
CREATE OR REPLACE FUNCTION auth_user_role()
RETURNS TEXT LANGUAGE sql STABLE AS $$
  SELECT role::TEXT FROM profiles WHERE id = auth.uid();
$$;

-- profiles: usuário vê o próprio perfil; admin vê todos
CREATE POLICY "profiles_select_own"   ON profiles FOR SELECT
  USING (id = auth.uid() OR auth_user_role() = 'admin');
CREATE POLICY "profiles_insert_admin" ON profiles FOR INSERT
  WITH CHECK (auth_user_role() = 'admin');
CREATE POLICY "profiles_update_own"   ON profiles FOR UPDATE
  USING (id = auth.uid() OR auth_user_role() = 'admin');
CREATE POLICY "profiles_delete_admin" ON profiles FOR DELETE
  USING (auth_user_role() = 'admin');

-- suppliers: todos autenticados lêem; admin modifica
CREATE POLICY "suppliers_select_auth"  ON suppliers FOR SELECT  USING (auth.role() = 'authenticated');
CREATE POLICY "suppliers_insert_admin" ON suppliers FOR INSERT  WITH CHECK (auth_user_role() = 'admin');
CREATE POLICY "suppliers_update_admin" ON suppliers FOR UPDATE  USING (auth_user_role() = 'admin');
CREATE POLICY "suppliers_delete_admin" ON suppliers FOR DELETE  USING (auth_user_role() = 'admin');

-- products: todos autenticados lêem; admin modifica
CREATE POLICY "products_select_auth"  ON products FOR SELECT  USING (auth.role() = 'authenticated');
CREATE POLICY "products_insert_admin" ON products FOR INSERT  WITH CHECK (auth_user_role() = 'admin');
CREATE POLICY "products_update_admin" ON products FOR UPDATE  USING (auth_user_role() = 'admin');
CREATE POLICY "products_delete_admin" ON products FOR DELETE  USING (auth_user_role() = 'admin');

-- stock_movements: autenticados lêem; usuário e admin inserem; admin atualiza/deleta
CREATE POLICY "stock_select_auth"    ON stock_movements FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "stock_insert_auth"    ON stock_movements FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "stock_update_admin"   ON stock_movements FOR UPDATE USING (auth_user_role() = 'admin');
CREATE POLICY "stock_delete_admin"   ON stock_movements FOR DELETE USING (auth_user_role() = 'admin');

-- sales: autenticados lêem; usuário e admin inserem; admin atualiza/deleta
CREATE POLICY "sales_select_auth"   ON sales FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "sales_insert_auth"   ON sales FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "sales_update_admin"  ON sales FOR UPDATE USING (auth_user_role() = 'admin');
CREATE POLICY "sales_delete_admin"  ON sales FOR DELETE USING (auth_user_role() = 'admin');

-- sale_items: herdam da venda
CREATE POLICY "sale_items_select_auth"  ON sale_items FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "sale_items_insert_auth"  ON sale_items FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "sale_items_delete_admin" ON sale_items FOR DELETE USING (auth_user_role() = 'admin');

-- system_settings: autenticados lêem; admin modifica
CREATE POLICY "settings_select_auth"  ON system_settings FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "settings_update_admin" ON system_settings FOR UPDATE USING (auth_user_role() = 'admin');
CREATE POLICY "settings_insert_admin" ON system_settings FOR INSERT WITH CHECK (auth_user_role() = 'admin');

-- audit_logs: admin vê todos; usuário vê os próprios
CREATE POLICY "audit_select_admin" ON audit_logs FOR SELECT
  USING (auth_user_role() = 'admin' OR user_id = auth.uid());
CREATE POLICY "audit_insert_auth"  ON audit_logs FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ============================================================
-- STORAGE BUCKET para imagens de produtos
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "product_images_select_all" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "product_images_insert_auth" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-images' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "product_images_delete_admin" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'product-images' AND
    auth_user_role() = 'admin'
  );
