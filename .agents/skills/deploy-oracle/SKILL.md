---
name: deploy-oracle
description: Checklist operacional de build e deploy Docker Compose do Smart Stock na Oracle Cloud (ARM64/OCI) com MySQL 8.4 e Nginx. Usar ao validar Docker/deploy ou via /deploy-oracle.
---

# Deploy Docker & Oracle Cloud (`/deploy-oracle`)

## Checklist de Pré-Deploy e Build ARM64
1. **Variáveis `.env`:** confira `.env` contra `.env.example`; `DB_USERNAME` **não pode ser `root`** (MySQL 8.4 rejeita `MYSQL_USER=root`). Nunca versione `.env` ou `AGENTS.local.md`.
2. **Compatibilidade ARM64 (OCI Ampere):** garanta imagens oficiais multi-arch (`eclipse-temurin:21-*-alpine`, `node:22-alpine`, `nginx:1.27-alpine`, `mysql:8.4`), `mvnw` com quebras de linha LF (`\n`) e `package-lock.json` sincronizado para `npm ci`.
3. **Nginx (`smart-stock-frontend/nginx.conf`):** confirme `try_files $uri $uri/ /index.html;` e `location /api/ { proxy_pass http://backend:8080; }` (**sem barra final**, preservando `/api/`).
4. **Isolamento de Rede:** apenas `frontend` publica porta no host (`${FRONTEND_PORT:-80}:80`); `mysql` (3306) e `backend` (8080) ficam apenas na rede interna.

## Validação Pós-Subida na VM / Local
1. Subir: `docker compose up -d --build` (use `down` para reiniciar preservando dados; nunca `down -v` em produção).
2. Status: `docker compose ps` (`mysql` `healthy`, 3 serviços `Up`).
3. Logs e smoke test: `docker compose logs --tail=50 backend` (sem erro JDBC) e `curl -i http://localhost/api/produtos` (HTTP 200).
