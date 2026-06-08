-- ============================================================
-- FAME ERP — Seed de dados de exemplo
-- Execute no Supabase: Dashboard → SQL Editor → New query
-- Requer ao menos 1 usuário já cadastrado (faça login antes)
-- ============================================================

DO $$
DECLARE
  -- Usuário base (primeiro perfil cadastrado)
  uid UUID;

  -- Fornecedores
  sup1 UUID := gen_random_uuid();
  sup2 UUID := gen_random_uuid();
  sup3 UUID := gen_random_uuid();

  -- Produtos
  p01 UUID := gen_random_uuid(); -- J001 Anel Solitário
  p02 UUID := gen_random_uuid(); -- J002 Aliança Par
  p03 UUID := gen_random_uuid(); -- J003 Colar Veneziana
  p04 UUID := gen_random_uuid(); -- J004 Pingente Coração
  p05 UUID := gen_random_uuid(); -- J005 Brinco Argola
  p06 UUID := gen_random_uuid(); -- J006 Pulseira Elos
  p07 UUID := gen_random_uuid(); -- J007 Anel Prata 925
  p08 UUID := gen_random_uuid(); -- J008 Colar Gargantilha Prata
  p09 UUID := gen_random_uuid(); -- J009 Brinco Pérola
  p10 UUID := gen_random_uuid(); -- J010 Pulseira Riviera
  p11 UUID := gen_random_uuid(); -- J011 Anel Formatura
  p12 UUID := gen_random_uuid(); -- J012 Pingente Cruz

  -- Vendas
  s1 UUID := gen_random_uuid();
  s2 UUID := gen_random_uuid();
  s3 UUID := gen_random_uuid();
  s4 UUID := gen_random_uuid();
  s5 UUID := gen_random_uuid();
  s6 UUID := gen_random_uuid();
  s7 UUID := gen_random_uuid();
  s8 UUID := gen_random_uuid();

BEGIN
  -- --------------------------------------------------------
  -- Validação: precisa de um usuário para ser seller/partner
  -- --------------------------------------------------------
  SELECT id INTO uid FROM profiles ORDER BY created_at LIMIT 1;
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Nenhum usuário encontrado. Crie um usuário e faça login antes de rodar este script.';
  END IF;

  -- --------------------------------------------------------
  -- FORNECEDORES / FONTES
  -- --------------------------------------------------------
  INSERT INTO suppliers (id, name, notes, active) VALUES
    (sup1, 'Gold Source USA',
     'Fornecedor americano de joias em ouro 18k e 14k. Pedidos mínimos de 5 peças. Prazo de entrega: 15 dias úteis.',
     true),
    (sup2, 'Ourivesaria Paulista',
     'Fabricante nacional de joias em ouro 18k. Entrega expressa em 5 dias úteis. Parceiro desde 2020.',
     true),
    (sup3, 'Silver & Gems Importados',
     'Importador de prata 925 e pedras semi-preciosas. Origem: Tailândia e Índia. Frete incluso acima de $200.',
     true);

  -- --------------------------------------------------------
  -- PRODUTOS (price_usd é coluna gerada: cost_usd × markup)
  -- stock_quantity inserido como 0; trigger atualizará via movimentações
  -- --------------------------------------------------------
  INSERT INTO products (id, code, name, description, category, supplier_id, cost_usd, markup, stock_quantity, min_stock, status) VALUES
    (p01, 'J001', 'Anel Solitário Ouro 18k',
     'Anel clássico em ouro 18k com zircônia central de 5mm. Disponível nos tamanhos 12 ao 28.',
     'Anéis', sup1, 85.00, 3.0, 0, 3, 'active'),

    (p02, 'J002', 'Aliança Ouro 18k — Par',
     'Par de alianças em ouro amarelo 18k, largura 4mm, acabamento liso polido. Peso aproximado: 5g o par.',
     'Alianças', sup1, 140.00, 2.8, 0, 2, 'active'),

    (p03, 'J003', 'Colar Veneziana Ouro 18k 45cm',
     'Corrente veneziana fina em ouro 18k, comprimento 45cm, espessura 1,2mm. Fecho lagosta.',
     'Colares', sup1, 65.00, 3.2, 0, 3, 'active'),

    (p04, 'J004', 'Pingente Coração Ouro 18k',
     'Pingente coração liso em ouro 18k com banho fosco. Compatível com colares de até 2mm.',
     'Pingentes', sup1, 42.00, 3.5, 0, 4, 'active'),

    (p05, 'J005', 'Brinco Argola Ouro 18k',
     'Brinco argola em ouro 18k, diâmetro 20mm, espessura 1,5mm. Fechamento por mola.',
     'Brincos', sup2, 55.00, 3.0, 0, 3, 'active'),

    (p06, 'J006', 'Pulseira Elos Ouro 18k',
     'Pulseira de elos ovalados em ouro 18k, comprimento 19cm, fecho borboleta.',
     'Pulseiras', sup1, 95.00, 2.8, 0, 5, 'active'),

    (p07, 'J007', 'Anel Aparador Prata 925',
     'Anel liso em prata 925 com acabamento polido, ideal para compor com outros anéis.',
     'Anéis', sup3, 22.00, 4.0, 0, 5, 'active'),

    (p08, 'J008', 'Colar Gargantilha Prata 925',
     'Gargantilha em prata 925 com pingente de lua, comprimento 40cm. Fecho lobster.',
     'Colares', sup3, 28.00, 3.8, 0, 5, 'active'),

    (p09, 'J009', 'Brinco Pérola com Ouro 18k',
     'Brinco de pérola cultivada 6mm com haste e bolinha em ouro 18k.',
     'Brincos', sup2, 68.00, 3.0, 0, 3, 'active'),

    (p10, 'J010', 'Pulseira Riviera Ouro 18k',
     'Pulseira riviera com 7 zircônias de 4mm cada, montagem em ouro 18k, comprimento 18cm.',
     'Pulseiras', sup1, 112.00, 2.8, 0, 8, 'active'),

    (p11, 'J011', 'Anel Formatura Ouro 18k',
     'Anel de formatura personalizado em ouro 18k com espaço para pedra e gravação.',
     'Anéis', sup2, 75.00, 3.2, 0, 8, 'active'),

    (p12, 'J012', 'Pingente Cruz Ouro 18k',
     'Pingente cruz trabalhada em ouro 18k, dimensões 15×10mm, acabamento fosco e brilhante.',
     'Pingentes', sup2, 38.00, 3.5, 0, 4, 'active');

  -- --------------------------------------------------------
  -- MOVIMENTAÇÕES DE ENTRADA (compras iniciais)
  -- O trigger fn_update_stock_on_movement atualiza stock_quantity
  -- --------------------------------------------------------
  INSERT INTO stock_movements (product_id, quantity, type, user_id, notes, created_at) VALUES
    (p01, 20, 'purchase', uid, 'Estoque inicial — Gold Source USA', NOW() - INTERVAL '95 days'),
    (p02, 15, 'purchase', uid, 'Estoque inicial — Gold Source USA', NOW() - INTERVAL '95 days'),
    (p03, 18, 'purchase', uid, 'Estoque inicial — Gold Source USA', NOW() - INTERVAL '95 days'),
    (p04, 25, 'purchase', uid, 'Estoque inicial — Gold Source USA', NOW() - INTERVAL '95 days'),
    (p05, 22, 'purchase', uid, 'Estoque inicial — Ourivesaria Paulista', NOW() - INTERVAL '95 days'),
    (p06,  5, 'purchase', uid, 'Estoque inicial — Gold Source USA',    NOW() - INTERVAL '95 days'),
    (p07, 30, 'purchase', uid, 'Estoque inicial — Silver & Gems',      NOW() - INTERVAL '95 days'),
    (p08, 20, 'purchase', uid, 'Estoque inicial — Silver & Gems',      NOW() - INTERVAL '95 days'),
    (p09, 15, 'purchase', uid, 'Estoque inicial — Ourivesaria Paulista', NOW() - INTERVAL '95 days'),
    (p10,  8, 'purchase', uid, 'Estoque inicial — Gold Source USA',    NOW() - INTERVAL '95 days'),
    (p11,  8, 'purchase', uid, 'Estoque inicial — Ourivesaria Paulista', NOW() - INTERVAL '95 days'),
    (p12, 20, 'purchase', uid, 'Estoque inicial — Ourivesaria Paulista', NOW() - INTERVAL '95 days');

  -- Reposição J03 e J07 após 1 mês
  INSERT INTO stock_movements (product_id, quantity, type, user_id, notes, created_at) VALUES
    (p03,  8, 'purchase', uid, 'Reposição de estoque', NOW() - INTERVAL '60 days'),
    (p07, 15, 'purchase', uid, 'Reposição de estoque', NOW() - INTERVAL '60 days');

  -- --------------------------------------------------------
  -- VENDAS
  -- Fórmula por item: profit = qty * price * 0.85 - qty * cost
  -- Taxa: 15% | Split: 70% parceiro / 30% vendedor | Câmbio: 5.0
  -- --------------------------------------------------------

  -- Venda 1 — 85 dias atrás | J001×1 + J004×1 = $402.00
  -- Profit: (255*0.85−85)+(147*0.85−42) = 131.75+82.95 = 214.70
  INSERT INTO sales (id, sale_date, seller_id, partner_id, client_name,
    exchange_rate, total_usd, total_brl, tax_rate, profit_split_a,
    partner_profit_usd, seller_profit_usd, notes)
  VALUES (s1, NOW() - INTERVAL '85 days', uid, uid, 'Maria Santos',
    5.0, 402.00, 2010.00, 15.0, 0.70, 150.29, 64.41, NULL);

  INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_usd, cost_usd, total_brl, profit_usd) VALUES
    (s1, p01, 1, 255.00, 85.00, 1275.00, 131.75),
    (s1, p04, 1, 147.00, 42.00,  735.00,  82.95);

  INSERT INTO stock_movements (product_id, quantity, type, user_id, sale_id, notes, created_at) VALUES
    (p01, -1, 'sale', uid, s1, 'Venda registrada', NOW() - INTERVAL '85 days'),
    (p04, -1, 'sale', uid, s1, 'Venda registrada', NOW() - INTERVAL '85 days');

  -- Venda 2 — 72 dias atrás | J002×1 = $392.00
  -- Profit: 392*0.85−140 = 193.20
  INSERT INTO sales (id, sale_date, seller_id, partner_id, client_name,
    exchange_rate, total_usd, total_brl, tax_rate, profit_split_a,
    partner_profit_usd, seller_profit_usd, notes)
  VALUES (s2, NOW() - INTERVAL '72 days', uid, uid, 'Ana Lima',
    5.0, 392.00, 1960.00, 15.0, 0.70, 135.24, 57.96, 'Aliança de noivado');

  INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_usd, cost_usd, total_brl, profit_usd) VALUES
    (s2, p02, 1, 392.00, 140.00, 1960.00, 193.20);

  INSERT INTO stock_movements (product_id, quantity, type, user_id, sale_id, notes, created_at) VALUES
    (p02, -1, 'sale', uid, s2, 'Venda registrada', NOW() - INTERVAL '72 days');

  -- Venda 3 — 60 dias atrás | J005×2 + J007×1 = $418.00
  -- Profit: 2*(165*0.85−55)+1*(88*0.85−22) = 170.50+52.80 = 223.30
  INSERT INTO sales (id, sale_date, seller_id, partner_id, client_name,
    exchange_rate, total_usd, total_brl, tax_rate, profit_split_a,
    partner_profit_usd, seller_profit_usd, notes)
  VALUES (s3, NOW() - INTERVAL '60 days', uid, uid, 'Carlos Oliveira',
    5.0, 418.00, 2090.00, 15.0, 0.70, 156.31, 66.99, NULL);

  INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_usd, cost_usd, total_brl, profit_usd) VALUES
    (s3, p05, 2, 165.00, 55.00, 1650.00, 170.50),
    (s3, p07, 1,  88.00, 22.00,  440.00,  52.80);

  INSERT INTO stock_movements (product_id, quantity, type, user_id, sale_id, notes, created_at) VALUES
    (p05, -2, 'sale', uid, s3, 'Venda registrada', NOW() - INTERVAL '60 days'),
    (p07, -1, 'sale', uid, s3, 'Venda registrada', NOW() - INTERVAL '60 days');

  -- Venda 4 — 45 dias atrás | J003×1 + J012×1 = $341.00
  -- Profit: (208*0.85−65)+(133*0.85−38) = 111.80+75.05 = 186.85
  INSERT INTO sales (id, sale_date, seller_id, partner_id, client_name,
    exchange_rate, total_usd, total_brl, tax_rate, profit_split_a,
    partner_profit_usd, seller_profit_usd, notes)
  VALUES (s4, NOW() - INTERVAL '45 days', uid, uid, 'Fernanda Costa',
    5.0, 341.00, 1705.00, 15.0, 0.70, 130.80, 56.06, NULL);

  INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_usd, cost_usd, total_brl, profit_usd) VALUES
    (s4, p03, 1, 208.00, 65.00, 1040.00, 111.80),
    (s4, p12, 1, 133.00, 38.00,  665.00,  75.05);

  INSERT INTO stock_movements (product_id, quantity, type, user_id, sale_id, notes, created_at) VALUES
    (p03, -1, 'sale', uid, s4, 'Venda registrada', NOW() - INTERVAL '45 days'),
    (p12, -1, 'sale', uid, s4, 'Venda registrada', NOW() - INTERVAL '45 days');

  -- Venda 5 — 35 dias atrás | J009×1 + J008×1 = $310.40
  -- Profit: (204*0.85−68)+(106.40*0.85−28) = 105.40+62.44 = 167.84
  INSERT INTO sales (id, sale_date, seller_id, partner_id, client_name,
    exchange_rate, total_usd, total_brl, tax_rate, profit_split_a,
    partner_profit_usd, seller_profit_usd, notes)
  VALUES (s5, NOW() - INTERVAL '35 days', uid, uid, 'Roberto Alves',
    5.0, 310.40, 1552.00, 15.0, 0.70, 117.49, 50.35, NULL);

  INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_usd, cost_usd, total_brl, profit_usd) VALUES
    (s5, p09, 1, 204.00, 68.00, 1020.00, 105.40),
    (s5, p08, 1, 106.40, 28.00,  532.00,  62.44);

  INSERT INTO stock_movements (product_id, quantity, type, user_id, sale_id, notes, created_at) VALUES
    (p09, -1, 'sale', uid, s5, 'Venda registrada', NOW() - INTERVAL '35 days'),
    (p08, -1, 'sale', uid, s5, 'Venda registrada', NOW() - INTERVAL '35 days');

  -- Venda 6 — 22 dias atrás | J010×1 = $313.60
  -- Profit: 313.60*0.85−112 = 154.56
  INSERT INTO sales (id, sale_date, seller_id, partner_id, client_name,
    exchange_rate, total_usd, total_brl, tax_rate, profit_split_a,
    partner_profit_usd, seller_profit_usd, notes)
  VALUES (s6, NOW() - INTERVAL '22 days', uid, uid, 'Patricia Mendes',
    5.0, 313.60, 1568.00, 15.0, 0.70, 108.19, 46.37, NULL);

  INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_usd, cost_usd, total_brl, profit_usd) VALUES
    (s6, p10, 1, 313.60, 112.00, 1568.00, 154.56);

  INSERT INTO stock_movements (product_id, quantity, type, user_id, sale_id, notes, created_at) VALUES
    (p10, -1, 'sale', uid, s6, 'Venda registrada', NOW() - INTERVAL '22 days');

  -- Venda 7 — 14 dias atrás | J006×1 + J011×1 = $506.00
  -- Profit: (266*0.85−95)+(240*0.85−75) = 131.10+129.00 = 260.10
  INSERT INTO sales (id, sale_date, seller_id, partner_id, client_name,
    exchange_rate, total_usd, total_brl, tax_rate, profit_split_a,
    partner_profit_usd, seller_profit_usd, notes)
  VALUES (s7, NOW() - INTERVAL '14 days', uid, uid, 'Juliana Rocha',
    5.0, 506.00, 2530.00, 15.0, 0.70, 182.07, 78.03, 'Presente de formatura');

  INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_usd, cost_usd, total_brl, profit_usd) VALUES
    (s7, p06, 1, 266.00, 95.00, 1330.00, 131.10),
    (s7, p11, 1, 240.00, 75.00, 1200.00, 129.00);

  INSERT INTO stock_movements (product_id, quantity, type, user_id, sale_id, notes, created_at) VALUES
    (p06, -1, 'sale', uid, s7, 'Venda registrada', NOW() - INTERVAL '14 days'),
    (p11, -1, 'sale', uid, s7, 'Venda registrada', NOW() - INTERVAL '14 days');

  -- Venda 8 — 5 dias atrás | J001×2 + J004×2 = $804.00
  -- Profit: 2*(255*0.85−85)+2*(147*0.85−42) = 263.50+165.90 = 429.40
  INSERT INTO sales (id, sale_date, seller_id, partner_id, client_name,
    exchange_rate, total_usd, total_brl, tax_rate, profit_split_a,
    partner_profit_usd, seller_profit_usd, notes)
  VALUES (s8, NOW() - INTERVAL '5 days', uid, uid, 'Beatriz Santos',
    5.0, 804.00, 4020.00, 15.0, 0.70, 300.58, 128.82, 'Kit presente — 2 anéis + 2 pingentes');

  INSERT INTO sale_items (sale_id, product_id, quantity, unit_price_usd, cost_usd, total_brl, profit_usd) VALUES
    (s8, p01, 2, 255.00, 85.00, 2550.00, 263.50),
    (s8, p04, 2, 147.00, 42.00, 1470.00, 165.90);

  INSERT INTO stock_movements (product_id, quantity, type, user_id, sale_id, notes, created_at) VALUES
    (p01, -2, 'sale', uid, s8, 'Venda registrada', NOW() - INTERVAL '5 days'),
    (p04, -2, 'sale', uid, s8, 'Venda registrada', NOW() - INTERVAL '5 days');

  -- --------------------------------------------------------
  -- Resultado esperado de estoque após todas as movimentações:
  -- J001: 20 − 1 − 2 = 17        J007: 30 + 15 − 1 = 44
  -- J002: 15 − 1 = 14             J008: 20 − 1 = 19
  -- J003: 18 + 8 − 1 = 25        J009: 15 − 1 = 14
  -- J004: 25 − 1 − 2 = 22        J010:  8 − 1 =  7  ⚠ alerta (min=8)
  -- J005: 22 − 2 = 20             J011:  8 − 1 =  7  ⚠ alerta (min=8)
  -- J006:  5 − 1 =  4  ⚠ alerta  J012: 20 − 1 = 19
  -- --------------------------------------------------------

  RAISE NOTICE '✅ Seed concluído com sucesso!';
  RAISE NOTICE '   → 3 fornecedores inseridos';
  RAISE NOTICE '   → 12 produtos inseridos';
  RAISE NOTICE '   → 14 movimentações de entrada';
  RAISE NOTICE '   → 8 vendas com 14 itens e movimentações de saída';
  RAISE NOTICE '   → 3 produtos com alerta de estoque baixo: J006, J010, J011';

END $$;
