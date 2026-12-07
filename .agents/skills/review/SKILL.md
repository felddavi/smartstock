---
name: review
description: Checklist executável pré-commit unificando auditoria de código e segurança no Smart Stock (TypeScript, Java/Spring, segredos e escopo). Usar antes de commitar ou via /review.
---

# Review Pré-Commit (`/review`)

Auditoria **somente leitura** antes de qualquer `git commit`. Não altere arquivos.

## Checklist Executável
1. **Escopo e Segredos:** rode `git status -s` e `git diff`. Confirme escopo estrito da tarefa e ausência de `.env`, `AGENTS.local.md`, senhas, tokens, IPs ou caminhos pessoais.
2. **Frontend TypeScript (`smart-stock-frontend/src/`):** busque e bloqueie `: any`, `as any`, `@ts-ignore`, `@ts-expect-error`, `as unknown as`, `console.log` de debug, emojis, `alert()` e `http://localhost:8080`.
3. **Backend Java (`smart-stock-backend/src/main/`):** confira `@Valid` em DTOs de entrada, `@Transactional` em operações compostas, ausência de stacktrace/segredos em respostas e preservação do erro 400 em texto simples.
4. **Contratos e Banco:** confira se mudanças em DTOs/entidades refletem em `src/types/dominio.ts` e se não há N+1 óbvio ou quebra de regra de negócio.
5. **Validação:** confira se rodaram `npm run typecheck && npm run lint && npm run build` (front) e/ou `.\mvnw.cmd test` (back) após a última edição.

## Saída
- **Veredito:** `APROVADO PARA COMMIT` ou `AJUSTAR ANTES DO COMMIT`.
- Liste achados por severidade (`Crítico`, `Alto`, `Médio`, `Baixo`) com arquivo e linha, e o que não pôde ser verificado.
