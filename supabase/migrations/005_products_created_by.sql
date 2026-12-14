-- ============================================================
-- FAME ERP - Migration 005: Usuário que cadastrou o produto
-- ============================================================

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_products_created_by ON products(created_by);

-- Preenche automaticamente a partir do histórico de auditoria (quando existir)
UPDATE products p
SET created_by = a.user_id
FROM (
  SELECT DISTINCT ON (record_id) record_id, user_id
  FROM audit_logs
  WHERE table_name = 'products'
    AND action = 'CREATE'
    AND user_id IS NOT NULL
  ORDER BY record_id, created_at ASC
) a
WHERE p.id = a.record_id
  AND p.created_by IS NULL;
