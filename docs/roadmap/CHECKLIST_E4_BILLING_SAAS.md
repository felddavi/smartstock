# CHECKLIST ETAPA 4 — MONETIZAÇÃO / BILLING SAAS (API DE PAGAMENTOS)

- **Objetivo:** Controlar planos, período de trial e status de assinatura por `Empresa`, integrando gateway de pagamento (Asaas ou Stripe) com Webhooks idempotentes e modo somente leitura para lojas inadimplentes.
- **Pré-requisitos:** Etapas 2 (Multi-Tenant/JWT) e 3 (HTTPS público para receber Webhooks) concluídas e em funcionamento.
- **Branch sugerida:** `feat/e4-billing-saas` (execução sequencial, 1 commit por tarefa após validação).

---

- [ ] **E4.1. Modelagem de Assinatura/Trial em `Empresa` e Tabela `webhook_eventos`**
  - **Objetivo:** Criar migration Flyway adicionando `plano`, `status_assinatura` (`TRIAL`, `ATIVO`, `INADIMPLENTE`, `CANCELADO`), `trial_ate`, `assinatura_externa_id` em `empresas` e a tabela `webhook_eventos` (`evento_id UNIQUE`) para idempotência.
  - **Arquivos prováveis:** `V5__billing_assinatura_webhooks.sql`, `Empresa.java`, `StatusAssinatura.java`, `PlanoEmpresa.java`, `WebhookEvento.java`, `WebhookEventoRepository.java`.
  - **Dependência:** Etapas 2 e 3 concluídas.
  - **Skill / Agente:** `executor` (`backend-spring.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - Migration compatível com MySQL 8.4 e H2 (`MODE=MySQL`); empresas legadas recebem status padrão válido (`TRIAL` ou `ATIVO`).
    - `.\mvnw.cmd test` passa 100%.

- [ ] **E4.2. Integração com Gateway (Asaas ou Stripe) e Geração de Checkout/Assinatura**
  - **Objetivo:** Implementar cliente HTTP para o gateway escolhido (usando `RestClient` nativo do Spring Boot, sem SDK pesado desnecessário) expondo `GET /api/assinatura` e `POST /api/assinatura/checkout` restrito a `ADMIN_LOJA`.
  - **Arquivos prováveis:** `BillingClient.java`, `AssinaturaService.java`, `AssinaturaController.java`, `AssinaturaDTOs`, `application.properties`, `.env.example`.
  - **Dependência:** Depende de **E4.1**.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`seguranca.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Chaves de API do gateway lidas apenas via variáveis de ambiente (`BILLING_API_KEY`, `BILLING_WEBHOOK_SECRET`), nunca commitadas.
    - Testes unitários com mock do `BillingClient` validam criação de checkout e tratamento de falha externa.

- [ ] **E4.3. Endpoint de Webhook Validado e Idempotente (`POST /api/webhooks/billing`)**
  - **Objetivo:** Receber notificações do gateway (pagamento confirmado, atraso, cancelamento), validar assinatura/token do cabeçalho, registrar `evento_id` em `webhook_eventos` e atualizar `status_assinatura` da `Empresa` de forma transacional.
  - **Arquivos prováveis:** `WebhookController.java`, `WebhookService.java`, `SecurityConfig.java` (liberar rota do webhook com validação própria de assinatura), `WebhookControllerTest.java`, `WebhookServiceTest.java`.
  - **Dependência:** Depende de **E4.2**.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`seguranca.md`, `qa-auditoria.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Webhook com assinatura/token inválido retorna `401`/`403` sem alterar dados.
    - Reenvio do mesmo `evento_id` é ignorado de forma idempotente (retorna `200 OK` sem duplicar efeitos).
    - `.\mvnw.cmd test` cobre todos os eventos e duplicidade.

- [ ] **E4.4. Filtro de Modo Somente Leitura para Lojas Inadimplentes/Expiradas**
  - **Objetivo:** Implementar filtro/interceptor após a autenticação JWT que permite `GET` (consulta e exportação PDF) e rotas de `/api/assinatura/**`, mas bloqueia escrita (`POST`, `PUT`, `PATCH`, `DELETE`) com HTTP `402 Payment Required` (ou `403`) quando a empresa estiver `INADIMPLENTE`/`CANCELADO` ou com `trial_ate` vencido.
  - **Arquivos prováveis:** `AssinaturaStatusFilter.java`, `SecurityConfig.java`, `AssinaturaStatusFilterTest.java`.
  - **Dependência:** Depende de **E4.3**.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`qa-auditoria.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Testes automatizados comprovam que loja `INADIMPLENTE` consegue fazer `GET /api/produtos` e `POST /api/assinatura/checkout`, mas tem `POST /api/vendas` e `POST /api/produtos` bloqueados.
    - `.\mvnw.cmd test` passa 100%.

- [ ] **E4.5. Frontend: Banner de Trial/Inadimplência, Tela de Assinatura e Tratamento de Bloqueio**
  - **Objetivo:** Sincronizar tipos via `executor` (`contratos-api.md`), exibir banner discreto de trial/pendência, criar tela/seção de Assinatura (`ADMIN_LOJA`) com botão para checkout e tratar respostas `402` no `api.ts` com mensagem clara.
  - **Arquivos prováveis:** `smart-stock-frontend/src/types/dominio.ts`, `smart-stock-frontend/src/api.ts`, `smart-stock-frontend/src/views/AssinaturaView.tsx`, `smart-stock-frontend/src/App.tsx`, `smart-stock-frontend/src/components/Sidebar.tsx`.
  - **Dependência:** Depende de **E4.4**.
  - **Skill / Agente:** `executor` (`frontend-react.md`, `contratos-api.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Zero emojis, zero `any`, zero `alert()`; operador vê aviso claro quando a loja está em modo somente leitura e `ADMIN_LOJA` consegue iniciar regularização.
    - `npm run typecheck`, `npm run lint` e `npm run build` passam com 0 erros e 0 warnings.

- [ ] **E4.6. Revisão de Segurança e Validação em Sandbox do Gateway**
  - **Objetivo:** Executar `/revisor` e testar fluxo completo em ambiente sandbox (trial → checkout → webhook pago → ativo; webhook atraso → somente leitura).
  - **Arquivos prováveis:** `docs/roadmap/CHECKLIST_E4_BILLING_SAAS.md`.
  - **Dependência:** Depende de **E4.5**.
  - **Skill / Agente:** `revisor` (`qa-auditoria.md`, `seguranca.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - `/revisor` aprovado sem vazamento de chaves; fluxo sandbox validado ponta a ponta.
