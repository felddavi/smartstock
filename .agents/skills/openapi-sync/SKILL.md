---
name: openapi-sync
description: Sincroniza contratos de DTOs/entidades Java e endpoints SpringDoc (/v3/api-docs) com as interfaces TypeScript do frontend (src/types/dominio.ts). Usar ao alterar contratos da API ou via /openapi-sync.
---

# Sincronização de Contratos API ↔ TypeScript (`/openapi-sync`)

## Quando Usar
Ao criar ou alterar DTOs, entidades expostas, enums ou rotas em `smart-stock-backend`, ou quando houver dúvida sobre o payload real consumido pelo frontend.

## Passos
1. **Fonte de verdade:** leia os arquivos modificados em `smart-stock-backend/src/main/java/com/smartstock/backend/` (`controller/`, `dto/`, `model/`, `model/enums/`) — ou consulte `http://localhost:8080/v3/api-docs` se o backend estiver em execução.
2. **Conversão:** consulte [type-mapping.md](./references/type-mapping.md) para mapear tipos Java 21 para TypeScript estrito.
3. **Atualização:** atualize `smart-stock-frontend/src/types/dominio.ts` sem usar `any`, mantendo union literals para enums e atentando às diferenças entre payload de entrada e resposta (ex.: `tipo` no `POST` vs `tipoMovimentacao` no `GET /api/movimentacoes`).
4. **Impactos e validação:** ajuste os consumidores em `src/views/` e `src/components/` e valide com `npm run typecheck`, `npm run lint` e `npm run build` em `smart-stock-frontend`.
