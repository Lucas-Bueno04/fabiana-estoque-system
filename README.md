# FAME ERP — Sistema de Gestão de Joias

Sistema interno de gestão para a FAME Joias, desenvolvido com React + TypeScript + Supabase.

## Stack

- **Frontend:** React 19, TypeScript, Vite, TailwindCSS v4
- **Backend / DB:** Supabase (Auth, PostgreSQL, Storage)
- **Estado:** React Query (@tanstack/react-query)
- **Formulários:** React Hook Form + Zod
- **Roteamento:** React Router v7
- **Testes:** Vitest + Testing Library

## Início rápido

```bash
make setup   # instala dependências e cria o .env
# edite o .env com as credenciais do Supabase
make dev     # inicia o servidor de desenvolvimento
```

## Comandos

| Comando | Descrição |
|---------|-----------|
| `make setup` | Instalação completa (deps + .env) |
| `make dev` | Servidor de desenvolvimento |
| `make build` | Build de produção |
| `make test` | Roda os testes unitários |
| `make test-coverage` | Relatório de cobertura |
| `make lint` | ESLint |
| `make check` | Lint + testes (pré-commit) |
| `make clean` | Remove dist/ e coverage/ |

## Variáveis de ambiente

Crie um arquivo `.env` na raiz com:

```env
VITE_SUPABASE_URL=https://<seu-projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<sua-chave-publica>
```

> Use apenas a **publishable key** (anon). Nunca exponha a service role key no frontend.

## Banco de dados

Os arquivos SQL ficam em `supabase/`:

- `migrations/001_initial_schema.sql` — schema completo
- `security_hardening.sql` — políticas RLS + fix de criação de usuários
- `seed.sql` — dados de exemplo para desenvolvimento
