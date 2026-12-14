# CHECKLIST ETAPA 2 — AUTENTICAÇÃO (JWT) + MULTI-TENANT NA BASE

- **Objetivo:** Isolar dados por loja (`Empresa` / tenant) e proteger a API e o frontend com Spring Security + JWT stateless e perfis de acesso (`ADMIN_LOJA`, `OPERADOR_CAIXA`).
- **Pré-requisitos:** Etapa 1 (`Flyway`) concluída e validada. **Trava obrigatória:** NÃO publicar esta etapa para clientes externos na OCI antes de concluir a **Etapa 3 (HTTPS, perfil `prod` e CORS restrito)**.
- **Branch sugerida:** `feat/e2-auth-multitenant` (execução sequencial, 1 commit por tarefa após validação).

---

- [ ] **E2.1. Migration Multi-Tenant Segura (`Empresa`, `Usuario` e `empresa_id` preservando dados legados)**
  - **Objetivo:** Criar tabelas `empresas` e `usuarios` e adicionar `empresa_id` em `produtos`, `movimentacoes` e `vendas` sem perda de dados, promovendo `UNIQUE(empresa_id, codigo_barras)`.
  - **Arquivos prováveis:** `V4__empresas_usuarios_multitenant.sql`, `Empresa.java`, `Usuario.java`, `PerfilUsuario.java`, `Produto.java`, `Movimentacao.java`, `Venda.java`, `EmpresaRepository.java`, `UsuarioRepository.java`.
  - **Dependência:** Etapa 1 concluída.
  - **Skill / Agente:** `executor` (`backend-spring.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Sequência segura na migration: cria `empresas` → insere empresa padrão para registros legados → adiciona `empresa_id` *nullable* → faz `UPDATE` nos registros existentes → aplica `NOT NULL`, FK, índices `(empresa_id, ...)` e `UNIQUE(empresa_id, codigo_barras)`.
    - `.\mvnw.cmd test` compila e aplica a migration sem erro no H2 (`MODE=MySQL`).

- [ ] **E2.2. Configurar Spring Security + Nimbus JWT (`oauth2-resource-server`) e `TenantContext`**
  - **Objetivo:** Adicionar `spring-boot-starter-security`, `spring-boot-starter-oauth2-resource-server` e `spring-security-test` (dependências exigem aprovação), configurar JWT stateless com BCrypt e extrair `empresaId` exclusivamente do token validado.
  - **Arquivos prováveis:** `smart-stock-backend/pom.xml`, `SecurityConfig.java`, `JwtService.java`, `TenantContext.java`, `AuthController.java`, `AuthService.java`, `AuthDTOs`, `application.properties`, `.env.example`.
  - **Dependência:** Depende de **E2.1**.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`seguranca.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Endpoints públicos apenas para `/api/auth/login`, `/api/auth/registrar-loja` e `/actuator/health`; demais rotas exigem `Bearer` JWT.
    - `empresaId` e `perfil` nunca são aceitos via query/body do cliente — sempre derivados do JWT no servidor.
    - Chave/segredo JWT injetado via variável de ambiente (`JWT_SECRET` ou par RSA), nunca hardcoded.

- [ ] **E2.3. Isolar Queries/Services por `empresaId` e Aplicar Regras de Perfil (`ADMIN_LOJA` vs. `OPERADOR_CAIXA`)**
  - **Objetivo:** Garantir que todos os repositórios e services filtrem e persistam registros estritamente pelo `empresaId` do `TenantContext` e restrinjam ações administrativas (ex.: exclusão/cadastro de produto) ao perfil `ADMIN_LOJA`.
  - **Arquivos prováveis:** `ProdutoRepository.java`, `MovimentacaoRepository.java`, `VendaRepository.java`, `ProdutoService.java`, `MovimentacaoService.java`, `VendaService.java`, controllers.
  - **Dependência:** Depende de **E2.2**.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`seguranca.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Todas as buscas por ID usam `findByIdAndEmpresaId` (retornando `404` se pertencer a outro tenant).
    - `OPERADOR_CAIXA` consegue operar PDV e consultas permitidas, mas recebe `403 Forbidden` em ações restritas a `ADMIN_LOJA`.

- [ ] **E2.4. Adaptar Testes Existentes para Security e Criar Testes de Isolamento Cross-Tenant**
  - **Objetivo:** Atualizar os testes `@WebMvcTest` e `@SpringBootTest` para o Spring Security e adicionar suíte automatizada provando isolamento total entre Empresa A e Empresa B.
  - **Arquivos prováveis:** `ProdutoControllerTest.java`, `MovimentacaoControllerTest.java`, `VendaControllerTest.java`, `VendaIntegrationTest.java`, `AuthControllerTest.java`, `TenantIsolationIntegrationTest.java`.
  - **Dependência:** Depende de **E2.3**.
  - **Skill / Agente:** `revisor` (`qa-auditoria.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Teste comprova que token da Empresa A não lista, não lê por ID, não movimenta, não vende e não exclui produtos da Empresa B.
    - `.\mvnw.cmd test` passa 100% sem enfraquecer nenhum teste anterior.

- [ ] **E2.5. Frontend: Telas de Login/Onboarding, Interceptor Axios e Proteção por Perfil**
  - **Objetivo:** Implementar telas de Login e Cadastro de Loja (Design System Cloud), interceptor `Authorization: Bearer` + tratamento global de `401` em `src/api.ts`, exibição do nome/loja/perfil na `Topbar` com logout e ocultação de ações restritas por perfil.
  - **Arquivos prováveis:** `smart-stock-frontend/src/api.ts`, `smart-stock-frontend/src/types/dominio.ts`, `smart-stock-frontend/src/types/ui.ts`, `smart-stock-frontend/src/views/LoginView.tsx`, `smart-stock-frontend/src/components/Topbar.tsx`, `smart-stock-frontend/src/App.tsx`, `smart-stock-frontend/src/views/ProdutosView.tsx`.
  - **Dependência:** Depende de **E2.4** (e sincronização via `executor/references/contratos-api.md`).
  - **Skill / Agente:** `executor` (`frontend-react.md`, `contratos-api.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - `401` limpa sessão e retorna à tela de Login com Toast informativo; logout limpa estado global e carrinho.
    - `npm run typecheck`, `npm run lint` e `npm run build` passam com 0 erros e 0 warnings.

- [ ] **E2.6. Auditoria de Segurança e Review da Etapa 2 (Local Only)**
  - **Objetivo:** Executar `/revisor` (`qa-auditoria.md` e `seguranca.md`) validando JWT, BCrypt, ausência de vazamento cross-tenant e funcionamento local no Docker Compose.
  - **Arquivos prováveis:** `docs/roadmap/CHECKLIST_E2_AUTH_MULTITENANT.md`.
  - **Dependência:** Depende de **E2.5**.
  - **Skill / Agente:** `revisor` (`qa-auditoria.md`, `seguranca.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - `/revisor` aprovado; confirmação explícita de que o deploy público na OCI só ocorrerá após a **Etapa 3**.
