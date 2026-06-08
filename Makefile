# ============================================================
# FAME ERP — Makefile
# ============================================================
# Uso: make <target>
#   Ex: make setup   → instala dependências e configura o .env
#       make dev      → inicia servidor de desenvolvimento
#       make test     → roda todos os testes unitários
# ============================================================

.DEFAULT_GOAL := help
.PHONY: help setup install env dev build preview lint \
        test test-watch test-coverage test-report \
        check clean nuke

# ── Cores ─────────────────────────────────────────────────
BOLD  := \033[1m
RESET := \033[0m
GREEN := \033[32m
CYAN  := \033[36m
YELLOW:= \033[33m
RED   := \033[31m

# ── Variáveis ─────────────────────────────────────────────
NODE_MODULES := node_modules
ENV_FILE     := .env
ENV_EXAMPLE  := .env.example

# ============================================================
# HELP
# ============================================================

help: ## Exibe esta mensagem de ajuda
	@echo ""
	@echo "$(BOLD)FAME ERP — Comandos disponíveis$(RESET)"
	@echo ""
	@echo "  $(CYAN)Setup & Instalação$(RESET)"
	@grep -E '^(setup|install|env):.*##' $(MAKEFILE_LIST) | \
		awk 'BEGIN{FS=":.*##"}; {printf "  $(GREEN)make %-18s$(RESET) %s\n", $$1, $$2}'
	@echo ""
	@echo "  $(CYAN)Desenvolvimento$(RESET)"
	@grep -E '^(dev|build|preview|lint):.*##' $(MAKEFILE_LIST) | \
		awk 'BEGIN{FS=":.*##"}; {printf "  $(GREEN)make %-18s$(RESET) %s\n", $$1, $$2}'
	@echo ""
	@echo "  $(CYAN)Testes$(RESET)"
	@grep -E '^(test|test-watch|test-coverage|test-report):.*##' $(MAKEFILE_LIST) | \
		awk 'BEGIN{FS=":.*##"}; {printf "  $(GREEN)make %-18s$(RESET) %s\n", $$1, $$2}'
	@echo ""
	@echo "  $(CYAN)Utilitários$(RESET)"
	@grep -E '^(check|clean|nuke):.*##' $(MAKEFILE_LIST) | \
		awk 'BEGIN{FS=":.*##"}; {printf "  $(GREEN)make %-18s$(RESET) %s\n", $$1, $$2}'
	@echo ""

# ============================================================
# SETUP & INSTALAÇÃO
# ============================================================

setup: install env ## Instalação completa: dependências + .env
	@echo "$(GREEN)$(BOLD)✔ Setup concluído.$(RESET)"
	@echo ""
	@echo "  Próximos passos:"
	@echo "  1. Edite o $(BOLD).env$(RESET) com as credenciais do Supabase"
	@echo "  2. Execute $(BOLD)make dev$(RESET) para iniciar o servidor"

install: ## Instala as dependências npm
	@echo "$(CYAN)→ Instalando dependências...$(RESET)"
	@if [ ! -f package.json ]; then \
		echo "$(RED)Erro: package.json não encontrado.$(RESET)"; exit 1; \
	fi
	npm install
	@echo "$(GREEN)✔ Dependências instaladas.$(RESET)"

env: ## Cria o .env a partir do .env.example (se não existir)
	@if [ -f $(ENV_FILE) ]; then \
		echo "$(YELLOW)⚠ $(ENV_FILE) já existe — mantido sem alterações.$(RESET)"; \
	elif [ -f $(ENV_EXAMPLE) ]; then \
		cp $(ENV_EXAMPLE) $(ENV_FILE); \
		echo "$(GREEN)✔ $(ENV_FILE) criado a partir de $(ENV_EXAMPLE).$(RESET)"; \
	else \
		printf 'VITE_SUPABASE_URL=https://<seu-projeto>.supabase.co\nVITE_SUPABASE_ANON_KEY=<sua-chave-publica>\n' > $(ENV_FILE); \
		echo "$(GREEN)✔ $(ENV_FILE) criado com variáveis padrão.$(RESET)"; \
		echo "$(YELLOW)  ⚠ Preencha as credenciais do Supabase antes de iniciar.$(RESET)"; \
	fi

# ============================================================
# DESENVOLVIMENTO
# ============================================================

dev: $(NODE_MODULES) ## Inicia o servidor de desenvolvimento (Vite)
	@echo "$(CYAN)→ Iniciando servidor de desenvolvimento...$(RESET)"
	npm run dev

build: $(NODE_MODULES) ## Compila TypeScript + gera bundle de produção
	@echo "$(CYAN)→ Verificando tipos e gerando build...$(RESET)"
	npm run build
	@echo "$(GREEN)✔ Build gerado em dist/$(RESET)"

preview: $(NODE_MODULES) ## Serve o build de produção localmente
	@echo "$(CYAN)→ Servindo build de produção...$(RESET)"
	npm run preview

lint: $(NODE_MODULES) ## Executa ESLint em todos os arquivos
	@echo "$(CYAN)→ Rodando ESLint...$(RESET)"
	npm run lint
	@echo "$(GREEN)✔ Lint concluído sem erros.$(RESET)"

# ============================================================
# TESTES
# ============================================================

test: $(NODE_MODULES) ## Roda todos os testes unitários (uma vez)
	@echo "$(CYAN)→ Rodando suite de testes...$(RESET)"
	npm run test

test-watch: $(NODE_MODULES) ## Roda os testes em modo watch (re-executa ao salvar)
	@echo "$(CYAN)→ Iniciando testes em modo watch...$(RESET)"
	npm run test:watch

test-coverage: $(NODE_MODULES) ## Gera relatório de cobertura de código
	@echo "$(CYAN)→ Gerando relatório de cobertura...$(RESET)"
	npm run test:coverage
	@echo "$(GREEN)✔ Relatório gerado em coverage/$(RESET)"

test-report: test-coverage ## Gera cobertura e abre o relatório HTML no browser
	@echo "$(CYAN)→ Abrindo relatório de cobertura...$(RESET)"
	@if command -v xdg-open > /dev/null; then \
		xdg-open coverage/index.html; \
	elif command -v open > /dev/null; then \
		open coverage/index.html; \
	else \
		echo "$(YELLOW)Abra manualmente: coverage/index.html$(RESET)"; \
	fi

# ============================================================
# UTILITÁRIOS
# ============================================================

check: lint test ## Executa lint + testes (validação completa antes de commit)
	@echo "$(GREEN)$(BOLD)✔ Todos os checks passaram.$(RESET)"

clean: ## Remove build, cobertura e cache
	@echo "$(CYAN)→ Limpando artefatos...$(RESET)"
	rm -rf dist coverage .vite
	@echo "$(GREEN)✔ Limpo.$(RESET)"

nuke: clean ## Remove tudo incluindo node_modules (fresh start)
	@echo "$(YELLOW)→ Removendo node_modules...$(RESET)"
	rm -rf node_modules
	@echo "$(GREEN)✔ Ambiente zerado. Rode $(BOLD)make setup$(RESET)$(GREEN) para reinstalar.$(RESET)"

# ============================================================
# REGRA INTERNA: garante que node_modules existe
# ============================================================

$(NODE_MODULES): package.json
	@echo "$(YELLOW)⚠ node_modules ausente — executando npm install...$(RESET)"
	npm install
