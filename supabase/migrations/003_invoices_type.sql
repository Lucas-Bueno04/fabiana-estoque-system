-- ============================================================
-- FAME ERP - Migration 003: Tipo da Nota Fiscal (Entrada / Saída)
-- ============================================================

ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'exit';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'invoices_type_valid'
  ) THEN
    ALTER TABLE invoices
      ADD CONSTRAINT invoices_type_valid CHECK (type IN ('entry', 'exit'));
  END IF;
END$$;

CREATE INDEX IF NOT EXISTS idx_invoices_type ON invoices(type);
