-- ============================================================
-- FAME ERP - Migration 004: Vínculo de Produtos à Nota Fiscal
-- ============================================================

CREATE TABLE IF NOT EXISTS invoice_products (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id  UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL DEFAULT 1,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT invoice_products_qty_positive CHECK (quantity > 0),
  CONSTRAINT invoice_products_unique       UNIQUE (invoice_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_invoice_products_invoice ON invoice_products(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_products_product ON invoice_products(product_id);

-- Row Level Security
ALTER TABLE invoice_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "invoice_products_all" ON invoice_products;
CREATE POLICY "invoice_products_all" ON invoice_products
  USING  (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');
