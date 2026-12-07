---
name: backend-java-spring
description: API REST com Java 21, Spring Boot 4.1.1, MySQL 8.4 e OpenAPI 3: camadas, DTOs, validação, JPA e regras de negócio. Usar ao alterar o backend.
---

# Backend Smart Stock

## Estrutura e Contratos Reais
- Pacotes em `com.smartstock.backend`: `controller`, `service`, `repository`, `model`, `model.enums`, `dto`.
- Use injeção por construtor; nunca use `@Autowired` em campos.
- Configuração em `src/main/resources/application.properties` (`${DB_USERNAME}`, `${DB_PASSWORD}`; no Docker recebe override via `SPRING_DATASOURCE_URL`); Swagger em `/swagger-ui.html` e `/v3/api-docs`.
- Rotas atuais:
  - `/api/produtos`: entrada `ProdutoRequestDTO` (`record`); retorna entidade `Produto`.
  - `/api/movimentacoes`: entrada `MovimentacaoRequestDTO` (campo `tipo`); retorna `Movimentacao` (campo `tipoMovimentacao`).
  - `/api/vendas`: `VendaRequestDTO` → `VendaResponseDTO`; operação atômica sob `@Transactional` com preço unitário congelado e baixa de estoque + `Movimentacao` (`SAIDA_VENDA`).
- Erros 400 retornam texto simples (`ResponseEntity.badRequest().body(e.getMessage())`), consumido pelo front (`mensagemErro.ts`). Não altere esse formato sem alinhar com o front.

## Regras para Código Novo
- `Controller` valida entrada (`@Valid`) e delega; `Service` concentra negócio e transações (`@Transactional`); `Repository` só acessa dados.
- Use `record` DTOs no `@RequestBody`; não receba entidade JPA diretamente.
- Boot 4: `spring-boot-starter-webmvc`; Jackson 3 usa `tools.jackson`.
- JPA: enum com `@Enumerated(EnumType.STRING)`, chave `Long` (`GenerationType.IDENTITY`), valores monetários `BigDecimal(precision=10, scale=2)`.
- Movimentação: quantidade `> 0` e saída não pode deixar saldo negativo.

## Metas Futuras (só implementar se solicitado explicitamente)
- DTOs de resposta em `/api/produtos` e `/api/movimentacoes`, `@RestControllerAdvice`/`ProblemDetail`, Flyway, `/api/v1` e autenticação.
