---
name: testes-qa
description: Testes e validação de mudanças no Smart Stock com Spring Boot 4, JUnit 5, Mockito, MockMvc, H2 e React/TypeScript/Vite. Usar ao validar lógica, endpoints, interface ou bugs.
---

# Testes & QA Smart Stock

## Backend (`smart-stock-backend`)
- Services: JUnit 5 + Mockito sem contexto Spring; validar saldo, exceções e interações no repositório.
- Controllers: `@WebMvcTest` (`org.springframework.boot.webmvc.test.autoconfigure`) com `@MockitoBean` (`@MockBean`/`@SpyBean` foram removidos no Boot 4); validar status, corpo e payloads inválidos.
- Integração/Transações: `@SpringBootTest` com H2 em memória (`src/test/resources/application.properties`) validando commit e rollback atômico.
- Comando: `.\mvnw.cmd test` em `smart-stock-backend`.

## Frontend (`smart-stock-frontend`)
- Sem suíte de testes automatizados no front atualmente.
- Valide sempre com `npm run typecheck`, `npm run lint` e `npm run build` + roteiro manual (4 telas, Drawer, modais, PDF e PDV).
- Nunca afirme que a interface ou API foi testada se apenas `typecheck`/`lint`/`build` rodaram.

## Limites
- Não altere nem enfraqueça testes para mascarar falhas; nova dependência de teste exige confirmação.
