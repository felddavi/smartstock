# CHECKLIST ETAPA 3 — INFRAESTRUTURA DE PRODUÇÃO SAAS (DOMÍNIO, HTTPS E BACKUPS)

- **Objetivo:** Blindar a operação em produção na VM Oracle Cloud (ARM64) com perfil `prod`, CORS restrito, Swagger desabilitado, HTTPS, healthcheck do backend e rotina testada de backup/restore do MySQL.
- **Pré-requisitos:** Etapa 2 concluída localmente; domínio configurado apontando para a VM Oracle Cloud (via Cloudflare ou DNS direto).
- **Branch sugerida:** `feat/e3-infra-saas-prod` (execução sequencial, 1 commit por tarefa após validação).

---

- [ ] **E3.1. Perfil de Produção (`application-prod.properties`), CORS Restrito e Desativação do Swagger**
  - **Objetivo:** Separar configurações de produção desligando Swagger/OpenAPI e `show-sql`, substituindo `@CrossOrigin(origins = "*")` por configuração global de CORS via variável `CORS_ALLOWED_ORIGINS`.
  - **Arquivos prováveis:** `smart-stock-backend/src/main/resources/application-prod.properties`, `SecurityConfig.java` (ou `CorsConfig.java`), controllers (remoção de `@CrossOrigin(origins = "*")`), `.env.example`, `docker-compose.yml`.
  - **Dependência:** Etapa 2 concluída.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`seguranca.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - Com `SPRING_PROFILES_ACTIVE=prod`: `/swagger-ui.html` e `/v3/api-docs` retornam 404, `spring.jpa.show-sql=false` e CORS aceita apenas origens listadas em `CORS_ALLOWED_ORIGINS`.
    - `.\mvnw.cmd test` continua passando 100%.

- [ ] **E3.2. Healthcheck do Backend via Actuator e Endurecimento do `docker-compose.yml`**
  - **Objetivo:** Configurar `healthcheck` no serviço `backend` usando `/actuator/health`, condicionar `frontend` a `backend: condition: service_healthy` e limitar logs dos containers (`json-file` com `max-size`/`max-file`).
  - **Arquivos prováveis:** `docker-compose.yml`, `smart-stock-backend/src/main/resources/application.properties`, `smart-stock-backend/Dockerfile` (se necessário utilitário leve para probe).
  - **Dependência:** Depende de **E3.1**.
  - **Skill / Agente:** `revisor` (`deploy-oracle.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - `docker compose ps` mostra `mysql` e `backend` ambos `healthy`; `mysql` (3306) e `backend` (8080) permanecem sem portas publicadas no host.
    - Rotação de logs configurada para evitar esgotamento de disco na VM OCI.

- [ ] **E3.3. Configurar Domínio Próprio e HTTPS na VM Oracle ARM64 (Cloudflare ou Certbot)**
  - **Objetivo:** Habilitar tráfego exclusivamente HTTPS (TLS) para o domínio do Smart Stock, ajustando Nginx (`smart-stock-frontend/nginx.conf`), headers de segurança HTTP e Security List da OCI.
  - **Arquivos prováveis:** `smart-stock-frontend/nginx.conf`, `docker-compose.yml`, `docs/DEPLOY_ORACLE.md` (ou atualização de `README.md`).
  - **Dependência:** Depende de **E3.2**.
  - **Skill / Agente:** `revisor` (`deploy-oracle.md`, `seguranca.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Se via **Cloudflare (recomendado no MVP):** SSL/TLS Full Strict (ou Cloudflare Tunnel) ativo sem expor portas desnecessárias na OCI; se via **Certbot:** porta `443` aberta na Security List, redirecionamento `80 -> 443` e renovação automática agendada.
    - `curl -I https://<dominio>/api/produtos` responde `401` (JWT exigido) sobre HTTPS válido com headers `X-Content-Type-Options`, `X-Frame-Options` e `Referrer-Policy`.

- [ ] **E3.4. Rotina Automatizada de Backup do MySQL e Teste Real de Restore**
  - **Objetivo:** Criar script de dump diário compactado (`mysqldump --single-transaction`) via `cron` na VM OCI com retenção de N dias (ex.: 7–14 dias) e validar a restauração em ambiente limpo.
  - **Arquivos prováveis:** `scripts/backup-mysql.sh` (sem credenciais hardcoded — lê do `.env`), documentação operacional em `docs/`.
  - **Dependência:** Depende de **E3.2**.
  - **Skill / Agente:** `revisor` (`deploy-oracle.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - Script executa sem imprimir senhas em logs/stdout e gera `.sql.gz` válido.
    - Teste real de **restore** em container/banco temporário comprova integridade das tabelas e registros.

- [ ] **E3.5. Validação Final de Produção (`/revisor`)**
  - **Objetivo:** Executar `/revisor` (`deploy-oracle.md` e `qa-auditoria.md`) na VM OCI, validar login JWT ponta a ponta sobre HTTPS e liberar o ambiente para uso externo.
  - **Arquivos prováveis:** `docs/roadmap/CHECKLIST_E3_INFRA_SAAS.md`.
  - **Dependência:** Depende de **E3.3** e **E3.4**.
  - **Skill / Agente:** `revisor` (`deploy-oracle.md`, `qa-auditoria.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - `/revisor` aprovado; acesso em `https://<dominio>` com login, isolamento multi-tenant, CORS válido e Swagger bloqueado.
