# Regras do Projeto (sempre ativas)

## Stack Atual

- Backend: Java 21, Spring Boot 4.1.1, Maven, API REST/OpenAPI 3, Flyway, MySQL 8.4 (H2 em testes).
- Frontend: React 19, TypeScript (`strict`), Vite 8, Tailwind CSS v4, Axios (`/api` relativo), Oxlint.
- Infra: Docker Compose (`mysql`, `backend`, `frontend` com Nginx proxy reverso).

## Fluxo e Restrições Permanentes

- Trabalhe uma tarefa por vez conforme o checklist indicado; só avance após validação.
- Em demanda sem escopo fechado, planeje antes de codar; mudanças em > 3 arquivos exigem plano de até 5 linhas e confirmação.
- Não altere `pom.xml` ou `package.json` sem avisar; dependência nova exige confirmação.
- Nunca faça `git commit` nem `git push` sem pedido explícito.
- Nunca imprima, comite ou grave segredos, senhas, `.env`, `AGENTS.local.md` ou caminhos pessoais.
- Ao terminar: informe arquivos alterados/removidos, como validar e marque `[x]` no checklist indicado no prompt.

## Comandos de Validação

- Backend (`smart-stock-backend`): `.\mvnw.cmd test` e `.\mvnw.cmd spring-boot:run`.
- Frontend (`smart-stock-frontend`): `npm run typecheck`, `npm run lint`, `npm run build` e `npm run dev`.
- Docker (raiz): `docker compose up --build -d` e `docker compose down`.

## Código

- KISS/YAGNI; métodos coesos; nomes claros; sem números mágicos.
- Prefira imutabilidade (`final`, `record`, `const`); nunca engula exceções nem mude regras ao refatorar.
- Em desempenho, priorize I/O, queries N+1 e re-renders em loop; evite otimização prematura.

## Skills (carregue sob demanda ou via `/<nome>`)

- `arquiteto`: orquestrador e planejamento (somente leitura de código); analisa impacto, antecipa quebras e atualiza checklists em `docs/roadmap/`.
- `executor`: construtor full-stack & banco (Flyway, Java 21 / Spring Boot 4, React 19 / TS strict e sync DTO ↔ TS via `references/`).
- `revisor`: QA, auditoria pré-commit, segurança (JWT, cross-tenant, sem segredos) e deploy Docker/Oracle Cloud via `references/`.
