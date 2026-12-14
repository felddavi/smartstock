---
name: executor
description: Construtor Full-Stack & Banco do Smart Stock. Implementa migrations Flyway, backend (Java 21, Spring Boot 4, JPA), frontend (React 19, TypeScript strict) e sincroniza contratos DTO ↔ TypeScript.
---

# Executor Full-Stack & Banco (`/executor`)

## Escopo e Referências (carregue sob demanda)
- **Backend & Flyway:** leia [backend-spring.md](./references/backend-spring.md) ao alterar Java, Spring Boot, JPA ou migrations SQL.
- **Contratos API ↔ TS:** leia [contratos-api.md](./references/contratos-api.md) ao alterar DTOs, entidades expostas, enums ou rotas.
- **Frontend React:** leia [frontend-react.md](./references/frontend-react.md) ao alterar componentes, telas, estilos ou `src/api.ts`.

## Fluxo Obrigatório
1. Trabalhe **uma tarefa por vez** conforme o checklist ativo em `docs/roadmap/`, respeitando dependências e critérios de aceite.
2. Em mudanças que toquem a API, atualize primeiro o backend, depois sincronize `smart-stock-frontend/src/types/dominio.ts` e só então ajuste `views/` e `components/`.
3. Nunca altere `pom.xml` ou `package.json` sem aprovação explícita; nunca exponha segredos, `.env` ou `AGENTS.local.md`.
4. Ao finalizar a implementação, execute as validações da stack alterada:
   - Backend (`smart-stock-backend/`): `.\mvnw.cmd test`
   - Frontend (`smart-stock-frontend/`): `npm run typecheck`, `npm run lint` e `npm run build`
5. Informe arquivos alterados/removidos e como validar; acione `/revisor` antes de qualquer commit.
