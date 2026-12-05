# Banco de dados (Prisma + PostgreSQL)

Schema: `prisma/schema.prisma`. Migrations: `prisma/migrations/`.

## Modelos

| Modelo | Tabela | Pontos de atenção |
| --- | --- | --- |
| `User` | `users` | usuário da aplicação (dono do brechó); `email` único, `password_hash` |
| `Clients` | `clients` | cliente do brechó; `name`, `instagram_name`, `email`; tem muitas `Bags` |
| `Product` | `products` | `price`/`cost` são `Decimal`; `stock_type` enum `single`/`multiple`; `is_sold` |
| `Sales` | `sales` | `sale_id` é `BigInt` (atenção na serialização JSON); `bag_id` e `client_id` são opcionais e **sem FK** |
| `Bags` | `bags` | `is_delivered` + `delivered_at`; FK para `clients` |
| `BagProducts` | `bag_products` | N:N entre `bags` e `products` |

Todos os IDs são `String @id @default(uuid())`.

## Regras

1. **Mudou o `schema.prisma` → gerar migration**: `npx prisma migrate dev --name <snake_case>`. Nunca editar SQL de migration já aplicada; crie uma nova.
2. Depois de mexer no schema, rodar `npx prisma generate` — os use cases importam tipos de `@prisma/client` (`Bags`, `Product`, `StockType`).
3. **`Decimal` e `BigInt` não serializam direto em JSON.** O projeto tem `json-bigint` como dependência por causa de `Sales.sale_id`; converta antes de devolver na resposta.
4. Acesso ao banco **só** dentro de `src/repositories/prisma/`. Nenhum controller ou use case importa `@/lib/prisma`.
5. `prisma.$queryRaw` é usado onde precisa de agregação (ex.: `total_amount` em `PrismaBagRepository.findById`). Se usar, **sempre** com template tag parametrizado (`${id}`), nunca concatenação de string.
6. Ao adicionar um método no repositório Prisma, replicar o comportamento (inclusive ordenação e campos derivados) na versão `in-memory`, senão os testes passam medindo outra coisa.
