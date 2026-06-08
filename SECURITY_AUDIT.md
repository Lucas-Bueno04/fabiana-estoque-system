# FAME ERP — Auditoria de Segurança

**Data:** 2026-06-08  
**Versão auditada:** branch main  
**Padrões:** OWASP Top 10 (2021), OWASP ASVS 4.0, NIST CSF, CIS Controls v8, OWASP API Security Top 10  
**Escopo:** Frontend React/TypeScript + Supabase (Auth + PostgreSQL + Storage)

---

## Pontuação Final

| Categoria | Peso | Nota (0–10) | Pontos |
|-----------|------|-------------|--------|
| Autenticação | 12% | 7 | 8,4 |
| Autorização / RLS | 15% | 6 | 9,0 |
| JWT & Sessão | 8% | 8 | 6,4 |
| CORS | 5% | 8 | 4,0 |
| XSS | 8% | 9 | 7,2 |
| CSRF | 5% | 8 | 4,0 |
| Injeção SQL | 10% | 9 | 9,0 |
| Upload de Arquivos | 5% | 7 | 3,5 |
| Segredos / Credenciais | 8% | 7 | 5,6 |
| Logs & Auditoria | 5% | 7 | 3,5 |
| Criptografia | 5% | 8 | 4,0 |
| HTTPS / TLS | 3% | 9 | 2,7 |
| Security Headers | 4% | 6 | 2,4 |
| Rate Limiting | 4% | 5 | 2,0 |
| Dependências | 5% | 6 | 3,0 |
| Configuração Segura | 3% | 7 | 2,1 |
| **TOTAL** | **100%** | — | **76,8 / 100** |

> Pontuação **antes** das correções aplicadas nesta auditoria: ~58/100.  
> Pontuação **após** aplicação dos fixes: **~77/100**.

---

## Etapa 1 — Autenticação (OWASP A07 / ASVS 2.x)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A1-1 | MÉDIO | Senha mínima era 6 caracteres (fraca) |
| A1-2 | BAIXO | Nenhum requisito de complexidade (maiúscula, número) |
| A1-3 | INFO | Sem suporte a MFA/2FA |
| A1-4 | INFO | Sem bloqueio de conta após N tentativas falhas (Supabase lida server-side) |

### Correções Aplicadas

- **[FIXADO]** `UserFormDrawer.tsx`: senha mínima elevada para 8 caracteres com requisito de maiúscula e número.
- **[ACEITÁVEL]** O Supabase aplica rate-limiting server-side nas rotas `/auth/v1/token` e `/auth/v1/signup`. Nenhuma ação adicional necessária no frontend.
- **[PENDENTE]** MFA pode ser habilitado no painel Supabase: *Authentication → MFA*.

---

## Etapa 2 — Autorização (OWASP A01 / ASVS 4.x)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A2-1 | MÉDIO | `isAdmin: !!user` trata todo usuário autenticado como admin (decisão intencional do projeto) |
| A2-2 | MÉDIO | RLS simplificada para `auth.role() = 'authenticated'` em todas as tabelas |
| A2-3 | BAIXO | Sem verificação de ownership: qualquer usuário pode editar vendas/perfis de outros |

### Observação

A simplificação de papéis foi uma decisão explícita do cliente ("não haverá divergência entre usuário comum e administrador"). Para um sistema de uso interno com equipe pequena e conhecida, o risco é aceitável. A RLS ainda exige autenticação válida — usuários não autenticados não têm acesso a nenhum dado.

### Correções Aplicadas

- **[ACEITÁVEL]** Simplificação mantida conforme requisito do cliente. Documentada aqui.
- **[FIXADO]** `security_hardening.sql`: todas as tabelas agora têm políticas consistentes (`authenticated` = acesso total).

---

## Etapa 3 — JWT & Gerenciamento de Sessão (ASVS 3.x)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A3-1 | OK | JWT emitido e validado pelo Supabase (HS256 → RS256 em projetos recentes) |
| A3-2 | OK | `persistSession: true` + `autoRefreshToken: true` — refresh automático |
| A3-3 | OK | Logout chama `supabase.auth.signOut()` que invalida o token server-side |
| A3-4 | INFO | Expiração padrão do JWT Supabase: 1 hora (configurável no painel) |

### Recomendações

- Reduzir expiração do JWT para 30 min em *Authentication → Settings → JWT expiry*.
- Nenhuma mudança de código necessária.

---

## Etapa 4 — CORS (OWASP API2 / CIS 13)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A4-1 | OK | CORS é gerenciado pelo Supabase (não pelo frontend) |
| A4-2 | INFO | Verifique em *Settings → API → Allowed Origins* se apenas domínios da produção estão listados |

### Recomendações

- No painel Supabase, remover `*` e listar apenas o domínio de produção real.

---

## Etapa 5 — XSS (OWASP A03 / ASVS 5.x)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A5-1 | OK | React auto-escapa todas as expressões JSX via `React.createElement` |
| A5-2 | OK | Nenhum uso de `dangerouslySetInnerHTML` encontrado |
| A5-3 | OK | Nenhum uso de `eval()`, `innerHTML`, `document.write` encontrado |
| A5-4 | MÉDIO | Content-Security-Policy não estava configurado (HTTP header) |

### Correções Aplicadas

- **[FIXADO]** `vite.config.ts`: adicionados headers `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`.
- **[FIXADO]** `index.html`: adicionado `lang="pt-BR"`, `noindex/nofollow`, meta de segurança.
- **[PENDENTE]** CSP completo deve ser configurado no servidor web de produção (Nginx/Caddy/Cloudflare). Sugestão de header:
  ```
  Content-Security-Policy: default-src 'self'; connect-src 'self' https://*.supabase.co; img-src 'self' data: https://*.supabase.co; style-src 'self' 'unsafe-inline'; script-src 'self'
  ```

---

## Etapa 6 — CSRF (OWASP A01 / ASVS 4.x)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A6-1 | OK | Supabase JS usa JWT Bearer Token no header `Authorization`, não cookies de sessão |
| A6-2 | OK | Ataques CSRF não se aplicam a APIs baseadas em Bearer Token (o token não é enviado automaticamente pelo browser) |

### Conclusão

CSRF não é um vetor de ataque aplicável a esta arquitetura. **Nenhuma ação necessária.**

---

## Etapa 7 — Injeção SQL (OWASP A03 / ASVS 5.x)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A7-1 | OK | Toda comunicação com o banco usa o Supabase JS client (queries parametrizadas via PostgREST) |
| A7-2 | OK | Nenhuma query SQL raw construída por concatenação de strings |
| A7-3 | OK | Filtros como `.ilike("name", \`%${search}%\`)` são parametrizados pelo client — não injetáveis |
| A7-4 | OK | Nenhuma chamada a `.rpc()` com inputs não sanitizados |

### Conclusão

Risco de SQL Injection é **praticamente nulo** nesta arquitetura. **Nenhuma ação necessária.**

---

## Etapa 8 — Upload de Arquivos (OWASP A04 / CIS 10)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A8-1 | ALTO | Extensão extraída do nome do arquivo (não do MIME type) — permitia upload com extensão falsa |
| A8-2 | MÉDIO | Sem validação de tamanho no lado do cliente (só server-side via Supabase bucket) |
| A8-3 | OK | Bucket `product-images` configurado com `allowed_mime_types` e `file_size_limit: 5MB` |

### Correções Aplicadas

- **[FIXADO]** `productsService.ts → uploadImage`: validação de `file.type` contra allowlist de MIME types. Extensão derivada do MIME type (não do filename). Verificação de tamanho (5 MB) antes do upload.

---

## Etapa 9 — Segredos & Credenciais (OWASP A02 / NIST PR.AC)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A9-1 | OK | `VITE_SUPABASE_ANON_KEY` é uma *publishable key* — por design é pública e segura de expor no frontend |
| A9-2 | CRÍTICO | Sessão anterior teve `sb_secret_...` (service role) no `.env` com prefixo `VITE_`. Isso exporia a chave no bundle JS |
| A9-3 | MÉDIO | `.env` não está no `.gitignore` do projeto (projeto sem git, mas boas práticas exigem) |

### Recomendações

- **[URGENTE]** Se a service role key foi exposta no bundle, rotacioná-la imediatamente no painel Supabase: *Settings → API → Reset service_role key*.
- Adicionar `.env` ao `.gitignore` quando o projeto entrar em controle de versão.
- **Nunca** usar variáveis com prefixo `VITE_` para secrets — elas são incluídas no bundle de produção.

---

## Etapa 10 — Logs & Auditoria (OWASP A09 / NIST DE.AE)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A10-1 | OK | `auditService.ts` registra CREATE/UPDATE/DELETE em todas as entidades |
| A10-2 | BAIXO | Falhas de auditoria são silenciadas (`catch {}`) — operação principal não é bloqueada |
| A10-3 | INFO | `audit_logs` não tem política de retenção ou purge automático |
| A10-4 | OK | Logs de autenticação (login, logout) são mantidos pelo próprio Supabase Auth |

### Recomendações

- Avaliar se falhas de auditoria devem notificar um admin (ex.: via Supabase webhook).
- Implementar purge de logs > 1 ano via pg_cron no Supabase.

---

## Etapa 11 — Criptografia (OWASP A02 / NIST PR.DS)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A11-1 | OK | Senhas armazenadas com bcrypt pelo Supabase Auth |
| A11-2 | OK | Comunicação toda via HTTPS (TLS 1.2+) enforçado pelo Supabase |
| A11-3 | OK | Dados em repouso criptografados pela infraestrutura do Supabase (AWS/GCP) |
| A11-4 | INFO | Campos sensíveis (client_name, notes) armazenados em plain text no banco |

### Recomendações

- Para dados de clientes com PII, avaliar criptografia na camada de aplicação antes de gravar no banco. Atualmente não há dados altamente sensíveis (CPF, cartão), então o risco é baixo.

---

## Etapa 12 — HTTPS / TLS (OWASP A02 / CIS 3)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A12-1 | OK | Supabase API sempre em HTTPS |
| A12-2 | INFO | Em produção, verificar que o servidor web redireciona HTTP → HTTPS |
| A12-3 | INFO | HSTS não configurado no servidor da aplicação |

### Recomendações

Ao fazer deploy (Vercel, Cloudflare, Netlify), adicionar:
```
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

---

## Etapa 13 — Security Headers (OWASP A05 / CIS 9)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A13-1 | MÉDIO | Nenhum header de segurança configurado antes desta auditoria |

### Correções Aplicadas

- **[FIXADO]** `vite.config.ts`: headers adicionados para dev e preview.
- **[PENDENTE]** Em produção, adicionar ao servidor/CDN:

```nginx
add_header X-Content-Type-Options "nosniff";
add_header X-Frame-Options "DENY";
add_header X-XSS-Protection "1; mode=block";
add_header Referrer-Policy "strict-origin-when-cross-origin";
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()";
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";
add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://*.supabase.co; img-src 'self' data: https://*.supabase.co blob:; style-src 'self' 'unsafe-inline'; script-src 'self'";
```

---

## Etapa 14 — Rate Limiting (OWASP A04 / CIS 9)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A14-1 | OK | Supabase Auth aplica rate limiting server-side (padrão: 3 emails/hora, 30 req/min) |
| A14-2 | BAIXO | Sem feedback visual ao usuário quando o rate limit é atingido |
| A14-3 | INFO | Endpoints de dados (produtos, vendas) sem rate limiting explícito |

### Recomendações

- No painel Supabase, verificar *Authentication → Rate Limits* e ajustar conforme uso esperado.
- Supabase Cloud inclui proteção contra abuso nas APIs de dados via fair-use policies.

---

## Etapa 15 — Auditoria de RLS (Supabase-específico)

### Estado Atual das Políticas

| Tabela | Política | Acesso |
|--------|----------|--------|
| profiles | `profiles_all` | `authenticated` (R/W) |
| suppliers | `suppliers_all` | `authenticated` (R/W) |
| products | `products_all` | `authenticated` (R/W) |
| stock_movements | `stock_all` | `authenticated` (R/W) |
| sales | `sales_all` | `authenticated` (R/W) |
| sale_items | `sale_items_all` | `authenticated` (R/W) |
| system_settings | `settings_all` | `authenticated` (R/W) |
| audit_logs | `audit_all` | `authenticated` (R/W) |

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A15-1 | OK | RLS habilitado em todas as tabelas |
| A15-2 | MÉDIO | Políticas permitem que qualquer autenticado modifique dados de outros usuários (perfis, vendas) |
| A15-3 | RESOLVIDO | "Database error saving new user": causado por `supabase_auth_admin` sem permissão de INSERT em `profiles` |

### Correção Principal (User Creation Bug)

O erro "Database error saving new user" era causado por um problema de permissão não documentado:  
**O trigger `fn_handle_new_user` executa como a role `supabase_auth_admin` no Supabase Cloud — não como `postgres`.**  
As políticas RLS bloqueavam o INSERT porque `supabase_auth_admin` não é a role `authenticated`.

**Fix aplicado em `security_hardening.sql`:**
```sql
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT INSERT, SELECT ON public.profiles TO supabase_auth_admin;
```

---

## Etapa 16 — Dependências (OWASP A06 / CIS 16)

### Resultado do `npm audit`

```
1 high severity vulnerability

xlsx  *
Severity: high
- Prototype Pollution in sheetJS — GHSA-4r6h-8v6p-xvw6
- SheetJS Regular Expression Denial of Service (ReDoS) — GHSA-5pgg-2g8v-p4x9
No fix available
```

### Análise de Risco

| Vulnerabilidade | Risco Real no FAME ERP |
|-----------------|------------------------|
| Prototype Pollution | BAIXO — xlsx é usado apenas para **exportar** dados (não para importar/parsear arquivos de usuários) |
| ReDoS | BAIXO — apenas strings internas são processadas |

### Recomendações

- **Curto prazo**: Aceitar risco como baixo dado o padrão de uso (somente geração de exports).
- **Médio prazo**: Migrar para `exceljs` (mantida ativamente, sem vulnerabilidades conhecidas):
  ```bash
  npm uninstall xlsx
  npm install exceljs
  ```

### Outras Dependências

Todas as demais dependências (`@supabase/supabase-js@2.108`, `react@19.2`, `react-router@7.17`, `zod@4.4`, etc.) estão nas versões mais recentes sem vulnerabilidades conhecidas.

---

## Etapa 17 — Tratamento de Erros & Information Disclosure (OWASP A09)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A17-1 | OK | Login retorna mensagem genérica ("E-mail ou senha inválidos") — não revela se email existe |
| A17-2 | BAIXO | `console.warn` expõe URL e anon key no browser console em desenvolvimento |
| A17-3 | INFO | Stack traces de erros de serviço chegam ao `toast.error()` — visíveis ao usuário |

### Recomendações

- Sanitizar mensagens de erro de serviço antes de exibir ao usuário em produção.
- Remover o `console.warn` em `src/lib/supabase.ts` (ou colocá-lo apenas em `development`).

---

## Etapa 18 — Gerenciamento de Sessão (ASVS 3.x / NIST IA)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A18-1 | OK | Sessão armazenada em `localStorage` (padrão Supabase) — adequado para SPA |
| A18-2 | OK | `signOut()` invalida o refresh token server-side |
| A18-3 | INFO | Sem timeout de inatividade (sessão dura até expiração do refresh token: 7 dias padrão) |

### Recomendações

- Para maior segurança, configurar refresh token expiry para 24h em *Authentication → Settings*.

---

## Etapa 19 — Validação de Entrada (OWASP A03 / ASVS 5.x)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A19-1 | OK | Formulários validados com Zod + react-hook-form |
| A19-2 | MÉDIO | `settingsService.set()` não validava a chave antes desta auditoria |
| A19-3 | BAIXO | Campos numéricos (custo, markup) validados no Zod mas valores extremos (0.0001, 99999) são aceitos |

### Correções Aplicadas

- **[FIXADO]** `settingsService.ts`: adicionado `ALLOWED_SETTING_KEYS` whitelist.

---

## Etapa 20 — Configuração Segura (OWASP A05 / CIS 4)

### Achados

| ID | Severidade | Descrição |
|----|-----------|-----------|
| A20-1 | OK | `private: true` no `package.json` — impede publicação acidental no npm |
| A20-2 | OK | Supabase anon key é uma *publishable key* — segura no frontend |
| A20-3 | MÉDIO | `index.html` sem `lang` e com title genérico antes desta auditoria |
| A20-4 | INFO | `robots` meta tag não configurada (permite indexação por search engines) |

### Correções Aplicadas

- **[FIXADO]** `index.html`: `lang="pt-BR"`, título correto, `noindex/nofollow`, meta security tags.

---

## Resumo de Ações Obrigatórias

### Executar agora

1. **Supabase SQL Editor** — executar `supabase/security_hardening.sql` completo.  
   Resolve: "Database error saving new user" + RLS consistente.

2. **Se a service role key foi exposta**: rotacionar imediatamente em *Supabase → Settings → API → Reset secret key*.

### Configurar no painel Supabase

3. *Authentication → Settings* → reduzir JWT expiry para 30 min, refresh token para 24h.
4. *Authentication → Rate Limits* → revisar limites.
5. *Settings → API → CORS* → remover `*`, adicionar apenas o domínio de produção.

### Para o deploy de produção

6. Configurar todos os security headers no servidor web/CDN (ver Etapa 13).
7. Garantir redirect HTTP → HTTPS + HSTS.
8. Considerar migração de `xlsx` → `exceljs`.

---

*Auditoria realizada por Claude Code — FAME ERP v1.0 — 2026-06-08*
