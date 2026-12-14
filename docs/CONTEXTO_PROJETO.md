# Contexto do Projeto — Smart Stock

Documento rápido de referência para alinhar agentes e desenvolvedores sobre o estado atual do **Smart Stock**. Sempre priorize as regras de [`AGENTS.md`](../AGENTS.md), as skills em [`.agents/skills/`](../.agents/skills/) e o checklist da etapa ativa.

---

## 1. Visão Geral

O **Smart Stock** é um MVP full-stack de **Gestão de Estoque e Frente de Caixa (PDV)** para varejo, focado em controle de saldo em tempo real, alertas de estoque crítico, ajuste rápido de inventário (balanço) e vendas atômicas com histórico auditável.

---

## 2. Stack e Arquitetura Atual

- **Backend (`smart-stock-backend/`):**
  - Java 21, Spring Boot 4.1.1 (`spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`, `spring-boot-starter-flyway`), Lombok e SpringDoc OpenAPI 3 (`/swagger-ui.html`).
  - Pacote base: `com.smartstock.backend` (`controller`, `service`, `repository`, `model`, `model.enums`, `dto`).
  - Banco de dados: **MySQL 8.4** em execução local/Docker (via `DB_USERNAME`, `DB_PASSWORD`, `SPRING_DATASOURCE_URL`) e **H2 em memória (`MODE=MySQL`)** exclusivo para testes (`src/test/resources/application.properties`). Schema versionado via **Flyway** (`src/main/resources/db/migration/`, `ddl-auto=validate`, `baseline-on-migrate=true`).
- **Frontend (`smart-stock-frontend/`):**
  - React 19, TypeScript (`strict`), Vite 8, Axios e Oxlint.
  - Comunicação com a API centralizada em `src/api.ts` usando **caminho relativo** (`baseURL: ''`, rotas `/api/...`).
  - Em desenvolvimento (`npm run dev`), o proxy do `vite.config.js` redireciona `/api` para `http://localhost:8080`.
- **Infraestrutura Docker (`docker-compose.yml`):**
  - Serviços: `mysql` (`mysql:8.4` com volume `mysql_data` e healthcheck TCP), `backend` (JRE 21 Alpine, usuário não-root) e `frontend` (Nginx Alpine servindo o build estático e fazendo proxy reverso de `/api/` para `http://backend:8080`).
  - Apenas o Nginx (`frontend`) publica porta no host.

---

## 3. Domínio, Contratos REST e Regras de Negócio

### Produtos (`/api/produtos`)

- **Entidade `Produto`:** `id`, `nome`, `categoria`, `preco` (`BigDecimal(10,2)`), `precoCusto` (`BigDecimal(10,2)`, anulável), `codigoBarras` (SKU, `VARCHAR(64)`, anulável, índice simples sem `UNIQUE` global), `quantidade`, `estoqueMinimo`.
- **Payload (`ProdutoRequestDTO` — `POST`/`PUT`):** `nome` (obrigatório), `categoria` (obrigatória), `preco` (`> 0`), `precoCusto` (`>= 0`, opcional), `codigoBarras` (opcional), `quantidade` (`>= 0`), `estoqueMinimo` (`>= 0`).
- **Status de estoque (regra de domínio):**
  - **Esgotado:** `quantidade <= 0`
  - **Estoque Baixo (Crítico):** `quantidade > 0 && quantidade <= estoqueMinimo`
  - **Normal:** `quantidade > estoqueMinimo`

### Movimentações (`/api/movimentacoes`)

- **Enum `TipoMovimentacao`:**
  - Entradas (somam ao saldo): `ENTRADA_REPOSICAO`, `ENTRADA_DEVOLUCAO`
  - Saídas (subtraem do saldo, bloqueando saldo negativo): `SAIDA_VENDA`, `SAIDA_AVARIA`
- **Contrato JSON unificado (`tipo`):**
  - Tanto no `POST /api/movimentacoes` (`MovimentacaoRequestDTO`) quanto nas respostas (`MovimentacaoResponseDTO`), o campo chama-se **`tipo`** (`{ id, produto, tipo, quantidade, motivo, dataHora }`; fonte detalhada em `.agents/skills/executor/references/contratos-api.md`).
- **Ajuste Rápido de Inventário / Balanço (RF06):**
  - O operador informa a contagem física contada na prateleira (`inteiro >= 0`).
  - O frontend calcula `diferenca = contagemFisica - saldoAtual`. Se `diferenca < 0`, envia `POST /api/movimentacoes` com `SAIDA_AVARIA`; se `diferenca > 0`, envia com `ENTRADA_REPOSICAO` e `quantidade = |diferenca|`.

### Vendas Atômicas no PDV (`/api/vendas`)

- **Entidades:** `Venda` (`id`, `dataHora`, `valorTotal`, `formaPagamento`, `itens`) e `ItemVenda` (`id`, `venda`, `produto`, `quantidade`, `precoUnitario`, `subtotal`).
- **Enum `FormaPagamento`:** `DINHEIRO`, `PIX`, `CARTAO_DEBITO`, `CARTAO_CREDITO`.
- **Contratos:** `POST /api/vendas` recebe `VendaRequestDTO` (`{ formaPagamento, itens: [{ produtoId, quantidade }] }`) e retorna `VendaResponseDTO` (`201 Created`) ou texto simples (`400 Bad Request`); há também resumo comercial via `VendaResumoDTO`.
- **Atomicidade (`VendaService.realizarVenda` sob `@Transactional`):**
  1. Rejeita carrinho vazio ou itens com `quantidade <= 0`.
  2. Consolida quantidades de itens repetidos do mesmo produto antes de validar o saldo.
  3. Valida existência e saldo de **todos** os produtos antes de alterar qualquer registro (rollback total se qualquer item falhar).
  4. Congela o `precoUnitario` do momento da venda em `ItemVenda`, baixa o saldo de `Produto` e gera um registro em `Movimentacao` (`SAIDA_VENDA`, motivo `"Venda PDV #<id>"`) para cada item.
- **No Frontend:** os cálculos monetários do carrinho usam **centavos inteiros** (`Math.round(preco * 100)`) para evitar erros de ponto flutuante.

---

## 4. Comandos de Validação

- **Backend** (em `smart-stock-backend/`):
  - Rodar a suíte de testes automatizados (H2): `.\mvnw.cmd test`
  - Subir localmente: `.\mvnw.cmd spring-boot:run`
- **Frontend** (em `smart-stock-frontend/`):
  - Typecheck: `npm run typecheck`
  - Lint: `npm run lint`
  - Build de produção: `npm run build`
  - Servidor dev: `npm run dev`
- **Docker** (na raiz):
  - Subir stack completa: `docker compose up --build -d`
  - Parar mantendo dados: `docker compose down`
