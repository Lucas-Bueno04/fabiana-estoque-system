-- ============================================================
-- FAME Estoque - Migration 006: Tabela de Donos (owners)
-- ============================================================

CREATE TABLE IF NOT EXISTS owners (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       TEXT NOT NULL UNIQUE,
  notes      TEXT,
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_owners_active ON owners(active);
CREATE INDEX IF NOT EXISTS idx_owners_name   ON owners(name);

-- Row Level Security (padrão security_hardening.sql)
ALTER TABLE owners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owners_all" ON owners;
CREATE POLICY "owners_all" ON owners
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Coluna owner_id em products (referenciando owners)
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES owners(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_products_owner_id ON products(owner_id);

-- Donos iniciais (idempotente)
INSERT INTO owners (name, notes, active) VALUES
  ('FAME',  NULL, true),
  ('ANA',   NULL, true),
  ('FABI',  NULL, true),
  ('PAULA', NULL, true),
  ('CIDA',  NULL, true)
ON CONFLICT (name) DO NOTHING;
