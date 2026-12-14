-- ============================================================
-- FAME ERP - Migration 002: Notas Fiscais (invoices)
-- ============================================================

-- Enum de situação fiscal da nota
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'invoice_status') THEN
    CREATE TYPE invoice_status AS ENUM ('authorized', 'pending', 'cancelled');
  END IF;
END$$;

-- ============================================================
-- TABELA: invoices
-- ============================================================
CREATE TABLE IF NOT EXISTS invoices (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number  TEXT NOT NULL,
  series          TEXT,
  access_key      TEXT,
  issue_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  client_name     TEXT,
  amount          NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency        TEXT NOT NULL DEFAULT 'BRL',
  status          invoice_status NOT NULL DEFAULT 'authorized',
  sale_id         UUID REFERENCES sales(id) ON DELETE SET NULL,
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  pdf_path        TEXT,
  pdf_name        TEXT,
  xml_path        TEXT,
  xml_name        TEXT,
  image_path      TEXT,
  image_name      TEXT,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT invoices_amount_nonnegative CHECK (amount >= 0),
  CONSTRAINT invoices_currency_valid     CHECK (currency IN ('BRL', 'USD'))
);

CREATE INDEX IF NOT EXISTS idx_invoices_issue_date ON invoices(issue_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_user_id    ON invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_sale_id    ON invoices(sale_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status     ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_number     ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_access_key ON invoices(access_key);

-- ============================================================
-- ROW LEVEL SECURITY (padrão security_hardening.sql)
-- ============================================================
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "invoices_all" ON invoices;
CREATE POLICY "invoices_all" ON invoices
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================================
-- STORAGE BUCKET privado para arquivos de notas fiscais
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'invoice-files',
  'invoice-files',
  false,
  10485760,
  ARRAY[
    'application/pdf',
    'application/xml',
    'text/xml',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "invoice_files_select_auth" ON storage.objects;
CREATE POLICY "invoice_files_select_auth" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'invoice-files' AND
    auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "invoice_files_insert_auth" ON storage.objects;
CREATE POLICY "invoice_files_insert_auth" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'invoice-files' AND
    auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "invoice_files_update_auth" ON storage.objects;
CREATE POLICY "invoice_files_update_auth" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'invoice-files' AND
    auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "invoice_files_delete_auth" ON storage.objects;
CREATE POLICY "invoice_files_delete_auth" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'invoice-files' AND
    auth.role() = 'authenticated'
  );
