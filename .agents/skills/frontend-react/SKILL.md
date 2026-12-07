---
name: frontend-react
description: Interface do Smart Stock com React 19, TypeScript strict, Vite 8, Axios e Design System Cloud. Usar ao alterar componentes, telas, tipos ou consumo da API.
---

# Frontend Smart Stock

## Stack e Estrutura Atual
- React 19, TypeScript (`strict`, zero `any`, zero `@ts-ignore`/`@ts-expect-error`, `unknown` nos `catch`), Vite 8, Oxlint, `lucide-react`, `jspdf` + `jspdf-autotable` v5 (`autoTable(doc, ...)`).
- API centralizada em `src/api.ts` (`baseURL: ''`, rotas relativas `/api/...`); proxy no `vite.config.js` em dev e no Nginx em produção/Docker.
- Organização: `src/types/` (`dominio.ts`, `ui.ts`), `src/utils/` (`mensagemErro.ts`, `estoqueStatus.ts`), `src/components/` (`Topbar`, `Sidebar`, `ToastContainer`, `MovimentacaoModal`, `AjusteModal`), `src/views/` (`InicioView`, `ProdutosView` com Drawer lateral, `HistoricoView`, `PdvView`).
- Views e modais chamam `api` diretamente; `App.tsx` centraliza `produtos`, `movimentacoes` e `recarregar()`.

## Design System Cloud e Regras
- Paleta oficial: topbar `#1f2326`, fundo `#f5f6f7`, superfícies `#ffffff`, bordas `#e0e3e7`, destaque laranja `#e85d04` (hover `#c94d00`).
- **Zero emojis** e **zero `alert()`** (usar ícones `lucide-react` e `ToastContainer`).
- HTML semântico, labels associados, botões com `type` explícito e foco visível por teclado.
- Cálculos monetários em **centavos inteiros** (`Math.round(preco * 100)`); preserve travas de saldo no PDV e `extrairMensagemErro` nos `catch`.
- Validação obrigatória: `npm run typecheck`, `npm run lint` e `npm run build` em `smart-stock-frontend`.

## Metas Futuras (só implementar se solicitado explicitamente)
- Testes automatizados (Vitest + RTL), lazy-load do `jspdf`, criação de `hooks/`/`services/` e Demo Mode (`localStorage`).
