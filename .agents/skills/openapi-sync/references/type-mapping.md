# Mapeamento de Tipos: Java 21 / Spring Boot → TypeScript

| Java 21 / Jackson 3 | TypeScript (`strict`) | Observações no Smart Stock |
| :--- | :--- | :--- |
| `Long`, `Integer`, `int` | `number` | IDs e quantidades inteiras. |
| `BigDecimal` | `number` | Serializado como número JSON (ex.: `19.90`); no front, converter para centavos (`Math.round(preco * 100)`) ao somar/multiplicar. |
| `String` | `string` | Se anulável no banco/DTO (ex.: `motivo`), usar `string \| null`. |
| `LocalDateTime` | `string` | ISO-8601 (ex.: `"2026-11-22T18:30:00"`). |
| `boolean` / `Boolean` | `boolean` | — |
| `enum` (`@Enumerated(STRING)`) | Union literal (`'A' \| 'B'`) | Preferir union literal a `enum` TS para evitar código gerado no bundle. |
| `List<T>` | `T[]` | — |
| Entidade aninhada (`@ManyToOne`) | Interface do tipo relacionado | Ex.: `Movimentacao.produto: Produto`. |

## Contratos Atuais por Recurso

- **`/api/produtos`**
  - Entrada (`POST`, `PUT`): `ProdutoRequestDTO` → `ProdutoRequestDTO` (`nome`, `categoria`, `preco`, `quantidade`, `estoqueMinimo`).
  - Saída (`GET`, `POST`, `PUT`, `PATCH`): entidade `Produto` → `Produto` (inclui `id`).
- **`/api/movimentacoes`**
  - Entrada (`POST`): `MovimentacaoRequestDTO` → usa campo **`tipo`**: `TipoMovimentacao` e `motivo: string | null`.
  - Saída (`GET`, `POST`): entidade `Movimentacao` → usa campo **`tipoMovimentacao`**: `TipoMovimentacao`, `produto: Produto`, `dataHora: string`, `motivo: string | null`.
- **`/api/vendas`**
  - Entrada (`POST`): `VendaRequestDTO` (`{ itens: ItemVendaDTO[] }`).
  - Saída (`POST`, `GET`): `VendaResponseDTO` (`id`, `dataHora`, `valorTotal`, `itens: ItemVendaResponseDTO[]`).
