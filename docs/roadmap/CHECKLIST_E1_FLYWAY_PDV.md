# CHECKLIST ETAPA 1 — BLINDAGEM DO BANCO (FLYWAY) + CORE COMERCIAL DO PDV

- **Objetivo:** Versionar o schema do MySQL com Flyway sem quebrar dados existentes, enriquecer o núcleo comercial (`Produto` e `Venda`) e padronizar contratos de resposta.
- **Pré-requisitos:** Stack Docker/MySQL 8.4 funcionando; backup manual do MySQL na OCI realizado antes de aplicar a primeira migration em produção.
- **Branch sugerida:** `feat/e1-flyway-core-pdv` (execução sequencial, 1 commit por tarefa após validação).

---

- [x] **E1.1. Introduzir Flyway com `V1__schema_inicial.sql` compatível com MySQL 8.4 e H2**
  - **Objetivo:** Configurar `spring-boot-starter-flyway` + `flyway-mysql` (dependência exige aprovação), criar a migration inicial e migrar `ddl-auto` para `validate`.
  - **Arquivos prováveis:** `smart-stock-backend/pom.xml`, `smart-stock-backend/src/main/resources/application.properties`, `smart-stock-backend/src/test/resources/application.properties`, `smart-stock-backend/src/main/resources/db/migration/V1__schema_inicial.sql`.
  - **Dependência:** Backup manual do banco na OCI (se houver dados em produção).
  - **Skill / Agente:** `executor` (`backend-spring.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - `spring.flyway.baseline-on-migrate=true` e `spring.flyway.baseline-version=1` configurados para não quebrar o banco já populado na OCI.
    - SQL da `V1` compatível com MySQL 8.4 e H2 (`MODE=MySQL`); `spring.jpa.hibernate.ddl-auto=validate` ativo.
    - `.\mvnw.cmd test` passa com todos os testes (incluindo `VendaIntegrationTest` rodando sobre o schema do Flyway).

- [x] **E1.2. Evoluir `Produto` com `precoCusto` e `codigoBarras` (SKU) + Edição no Backend**
  - **Objetivo:** Adicionar `preco_custo` (`BigDecimal(10,2)`, anulável) e `codigo_barras` (`VARCHAR(64)`, anulável, apenas índice simples — **sem `UNIQUE` global**, pois será `UNIQUE(empresa_id, codigo_barras)` na E2) via `V2__produto_custo_sku.sql`.
  - **Arquivos prováveis:** `V2__produto_custo_sku.sql`, `Produto.java`, `ProdutoRequestDTO.java`, `ProdutoService.java`, `ProdutoServiceTest.java`, `ProdutoControllerTest.java`.
  - **Dependência:** Depende de **E1.1**.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`qa-auditoria.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - Migration `V2` aplicada sem quebrar registros existentes; `POST /api/produtos` e `PUT /api/produtos/{id}` aceitam e persistem `precoCusto` e `codigoBarras`.
    - `.\mvnw.cmd test` passa com novos cenários cobrindo cadastro e edição dos campos.

- [x] **E1.3. Evoluir `Venda` com `formaPagamento` e Resumo Comercial no Backend**
  - **Objetivo:** Adicionar enum `FormaPagamento` (`DINHEIRO`, `PIX`, `CARTAO_DEBITO`, `CARTAO_CREDITO`) em `Venda` via `V3__venda_forma_pagamento.sql` (com default para vendas legadas) e expor métricas básicas (faturamento e ticket médio) ou enriquecer `GET /api/vendas`.
  - **Arquivos prováveis:** `V3__venda_forma_pagamento.sql`, `FormaPagamento.java`, `Venda.java`, `VendaRequestDTO.java`, `VendaResponseDTO.java`, `VendaService.java`, `VendaController.java`, `VendaServiceTest.java`, `VendaControllerTest.java`, `VendaIntegrationTest.java`.
  - **Dependência:** Depende de **E1.1**.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`qa-auditoria.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - `POST /api/vendas` valida `formaPagamento` obrigatório e persiste dentro da mesma transação atômica.
    - `GET /api/vendas` e `GET /api/vendas/{id}` retornam `formaPagamento`; `.\mvnw.cmd test` passa 100%.

- [x] **E1.4. Padronizar Contrato de Resposta (`MovimentacaoResponseDTO`) e Sincronizar Tipos TS**
  - **Objetivo:** Resolver a assimetria `tipo` vs. `tipoMovimentacao` criando `MovimentacaoResponseDTO` (e opcionalmente `ProdutoResponseDTO`), mantendo o formato de erro 400 em texto simples (`mensagemErro.ts`), e sincronizar `src/types/dominio.ts`.
  - **Arquivos prováveis:** `MovimentacaoResponseDTO.java`, `MovimentacaoController.java`, `MovimentacaoService.java`, `smart-stock-frontend/src/types/dominio.ts` e consumidores afetados.
  - **Dependência:** Depende de **E1.2** e **E1.3**.
  - **Skill / Agente:** `executor` (`backend-spring.md`, `contratos-api.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Contrato único e consistente entre backend e `src/types/dominio.ts` (zero `any`); erros 400 continuam em texto simples.
    - `.\mvnw.cmd test`, `npm run typecheck`, `npm run lint` e `npm run build` passam com 0 erros.

- [x] **E1.5. Frontend: Edição de Produto (`PUT`), `precoCusto`/`codigoBarras`, `formaPagamento` no PDV e Consulta de Vendas**
  - **Objetivo:** Adicionar edição de produto no Drawer de `ProdutosView.tsx` (incluindo máscara BRL em `precoCusto` e campo `codigoBarras`), seletor de `formaPagamento` no `PdvView.tsx` e visão de histórico/resumo de vendas (ticket médio e faturamento).
  - **Arquivos prováveis:** `smart-stock-frontend/src/views/ProdutosView.tsx`, `smart-stock-frontend/src/views/PdvView.tsx`, `smart-stock-frontend/src/views/InicioView.tsx`, `smart-stock-frontend/src/views/HistoricoView.tsx`, `smart-stock-frontend/src/App.css`.
  - **Dependência:** Depende de **E1.4**.
  - **Skill / Agente:** `executor` (`frontend-react.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Zero emojis, zero `any`, zero `alert()`; edição via `PUT /api/produtos/{id}` e venda via `POST /api/vendas` com `formaPagamento` funcionando.
    - `npm run typecheck`, `npm run lint` e `npm run build` passam com 0 erros e 0 warnings.

- [x] **E1.6. Revisão Pré-Commit e Validação Docker da Etapa 1**
  - **Objetivo:** Auditar diff, testar subida limpa com Flyway no Docker Compose e validar o fluxo manual ponta a ponta.
  - **Arquivos prováveis:** `docs/roadmap/CHECKLIST_E1_FLYWAY_PDV.md`.
  - **Dependência:** Depende de **E1.5**.
  - **Skill / Agente:** `revisor` (`qa-auditoria.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - `/revisor` aprovado sem achados críticos/altos.
    - `docker compose up --build -d` sobe com Flyway aplicado em `mysql:8.4` sem erros nos logs e validação manual concluída em `http://localhost`.
