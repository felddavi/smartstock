# CHECKLIST ETAPA 5 — ESCALA DE PRODUTO, CROSS-PLATFORM (PWA / MOBILE) E RELATÓRIOS

- **Objetivo:** Tornar o Smart Stock instalável como PWA (Desktop + Mobile) com leitura de código de barras (USB + câmera), otimizar o bundle com lazy-load de PDF e entregar relatórios gerenciais (margem, curva ABC e fechamento de caixa).
- **Pré-requisitos:** Etapa 1 (`precoCusto`, `codigoBarras`, `formaPagamento`) e Etapa 3 (**HTTPS obrigatório** para Service Worker e câmera `getUserMedia`) concluídas.
- **Branch sugerida:** `feat/e5-pwa-relatorios` (execução sequencial, 1 commit por tarefa após validação).

---

- [ ] **E5.1. Configurar PWA Instalável (`manifest.json`, Ícones e Service Worker compatível com Vite 8)**
  - **Objetivo:** Adicionar `manifest.webmanifest`, ícones PWA (`192x192`, `512x512`), meta tags mobile em `index.html` e Service Worker para cache de assets estáticos (verificando compatibilidade de `vite-plugin-pwa` com `vite@8.3.0` antes de aprovar dependência, ou usando SW minimalista próprio).
  - **Arquivos prováveis:** `smart-stock-frontend/index.html`, `smart-stock-frontend/public/manifest.webmanifest`, `smart-stock-frontend/public/sw.js` (ou `vite.config.js`), `smart-stock-frontend/src/main.tsx`, `smart-stock-frontend/nginx.conf` (cache-control de `sw.js`).
  - **Dependência:** Etapa 3 (HTTPS) concluída.
  - **Skill / Agente:** `executor` (`frontend-react.md`) + `revisor` (`deploy-oracle.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - App reconhecido como instalável no Chrome/Edge (Desktop e Android) e com comportamento app-like no iOS (`apple-mobile-web-app-capable`), sem nunca fazer cache de respostas sensíveis de `/api/**`.
    - `npm run typecheck`, `npm run lint` e `npm run build` passam com 0 erros.

- [ ] **E5.2. Leitura de Código de Barras no PDV e em Produtos (Leitor USB + Câmera Mobile)**
  - **Objetivo:** Implementar busca/adição instantânea por `codigoBarras` via leitor USB (entrada rápida de teclado + `Enter` no PDV, sem dependência) e modal opcional de leitura via câmera traseira (`getUserMedia`, dependência exige aprovação se usar lib leve como `html5-qrcode`/`@zxing/browser`).
  - **Arquivos prováveis:** `smart-stock-frontend/src/views/PdvView.tsx`, `smart-stock-frontend/src/views/ProdutosView.tsx`, `smart-stock-frontend/src/components/LeitorCodigoBarrasModal.tsx`.
  - **Dependência:** Depende de **E5.1** (HTTPS para câmera).
  - **Skill / Agente:** `executor` (`frontend-react.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Bipar um código de barras no PDV (USB ou câmera) adiciona o produto diretamente ao carrinho respeitando a trava de saldo; código não encontrado exibe Toast claro.
    - No Drawer de Produtos, bipar preenche o campo `codigoBarras`.
    - `npm run typecheck`, `npm run lint` e `npm run build` passam com 0 erros.

- [ ] **E5.3. Endpoints de Relatórios Gerenciais no Backend (Margem, Curva ABC e Fechamento de Caixa)**
  - **Objetivo:** Criar endpoints agregados filtrados por período (`dataInicio`, `dataFim`) e `empresaId` do `TenantContext`: fechamento de caixa agrupado por `formaPagamento`, margem/lucro estimado (`precoUnitario - precoCusto`) e ranking Curva ABC de produtos.
  - **Arquivos prováveis:** `RelatorioController.java`, `RelatorioService.java`, `VendaRepository.java`, `ItemVendaRepository.java`, `RelatorioDTOs`, `RelatorioServiceTest.java`, `RelatorioControllerTest.java`.
  - **Dependência:** Etapas 1 e 2 concluídas.
  - **Skill / Agente:** `executor` (`backend-spring.md`) + `revisor` (`qa-auditoria.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Queries agregadas no banco (evitando carregar todas as vendas em memória ou N+1) e estritamente filtradas por `empresaId`.
    - `.\mvnw.cmd test` passa 100% cobrindo período vazio, produtos sem `precoCusto` e isolamento entre tenants.

- [ ] **E5.4. Frontend: Tela de Relatórios Gerenciais e Lazy-Load de `jspdf`/`jspdf-autotable`**
  - **Objetivo:** Sincronizar tipos via `executor` (`contratos-api.md`), criar tela de Relatórios (fechamento de caixa por forma de pagamento, margem estimada e Curva ABC) com filtro por período e converter todas as exportações PDF (`HistoricoView` e `RelatoriosView`) para *dynamic import* (`await import('jspdf')`).
  - **Arquivos prováveis:** `smart-stock-frontend/src/types/dominio.ts`, `smart-stock-frontend/src/types/ui.ts`, `smart-stock-frontend/src/views/RelatoriosView.tsx`, `smart-stock-frontend/src/views/HistoricoView.tsx`, `smart-stock-frontend/src/utils/exportarPdf.ts`, `smart-stock-frontend/src/App.tsx`, `smart-stock-frontend/src/components/Sidebar.tsx`.
  - **Dependência:** Depende de **E5.3**.
  - **Skill / Agente:** `executor` (`frontend-react.md`, `contratos-api.md`) — **raciocínio mais pesado**.
  - **Critérios de aceite:**
    - Chunk principal do `vite build` reduzido significativamente (com `jspdf` isolado em chunk carregado apenas ao clicar em `Exportar PDF`).
    - Zero emojis, zero `any`, zero `alert()`; `npm run typecheck`, `npm run lint` e `npm run build` passam com 0 erros e 0 warnings.

- [ ] **E5.5. Auditoria Mobile/PWA, Review Final e Validação no Docker**
  - **Objetivo:** Executar `/revisor`, validar build Docker (`docker compose up -d --build`) e conferir no dispositivo real (mobile + desktop) a instalação PWA, câmera/leitor USB e os relatórios gerenciais.
  - **Arquivos prováveis:** `docs/roadmap/CHECKLIST_E5_PWA_RELATORIOS.md`, `README.md`.
  - **Dependência:** Depende de **E5.2** e **E5.4**.
  - **Skill / Agente:** `revisor` (`qa-auditoria.md`) — **mecânica simples**.
  - **Critérios de aceite:**
    - `/revisor` aprovado; Lighthouse/DevTools confirma PWA instalável sobre HTTPS, bundle inicial enxuto e todos os fluxos mobile validados sem erros no console.
