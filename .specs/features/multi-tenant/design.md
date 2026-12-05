# Multi-Tenant Design

**Spec**: `.specs/features/multi-tenant/spec.md`
**Status**: Approved - 2026-12-05 - user: "Pode seguir coma opção A"

---

## Architecture Overview

O fluxo Controller → Use Case → Repository continua o mesmo. O tenant é o `sub` do JWT: o `ensureAuthenticated` valida o token, extrai o `sub` e o grava em `request.user_id`. O controller lê só esse campo, nunca o corpo, a query nem os parâmetros, e o passa ao use case. O use case repassa o `user_id` a **todo** método de repositório (abordagem escolhida: `user_id` explícito). Cada consulta Prisma filtra por `user_id`, e o repositório in-memory filtra do mesmo jeito. É isso que deixa os testes unitários provarem o isolamento com dois `user_id` no mesmo repositório.

```mermaid
sequenceDiagram
    participant H as HTTP request
    participant M as ensureAuthenticated
    participant C as Controller
    participant U as Use Case
    participant R as Repository (Prisma | in-memory)
    participant DB as PostgreSQL

    H->>M: Authorization: Bearer <token>
    alt token inválido ou sem sub
        M-->>H: 401 { message: 'Invalid token' }
    end
    M->>M: request.user_id = payload.sub
    M->>C: done()
    C->>C: Zod parse(body/params) — descarta user_id do input
    C->>U: execute({ ...data, user_id: request.user_id })
    U->>R: findById(id, user_id)
    R->>DB: WHERE id = $1 AND user_id = $2
    DB-->>R: null (registro de outra loja)
    R-->>U: null
    U-->>C: throw XNotFoundError
    C-->>H: 404 { message: 'X not found' }
```

Operações compostas validam a posse de **todas** as referências antes da primeira escrita. Isso mantém o padrão da feature anterior (AD-001): a recusa acontece antes de qualquer `create` ou `$transaction`, então TEN-13, TEN-15, TEN-16 e TEN-19 valem por construção.

```mermaid
flowchart TD
    S[POST /sales] --> C1{client_id da loja?}
    C1 -- não --> E1[404 Client not found]
    C1 -- sim --> B1{bag_id da loja?}
    B1 -- não --> E2[404 Bag not found]
    B1 -- sim --> P1{todos os produtos da loja?<br/>findManyByIds ids, user_id}
    P1 -- não --> E3[404 Product not found]
    P1 -- sim --> V[regras atuais: is_sold, stock]
    V --> T[insertTransaction effect com user_id]
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `ensureAuthenticated` | `src/middlewares/ensure-authenticated.ts` | Já chama `verify`; passa a usar o payload devolvido para extrair o `sub` |
| `sub` no token | `src/http/controllers/authenticate-user-controller.ts:30` | Já assina com `sub: user.id`; nada muda na emissão |
| `ClientNotFoundError`, `ProductNotFoundError` | `src/use-cases/errors/` | Usados como resposta de acesso cruzado (404 sem vazar a existência do ID) |
| Validação antes de escrever + `insertTransaction` | `src/use-cases/insert-sales-use-case.ts`, AD-001 | A posse de cliente e sacola entra na mesma fase de validação |
| Teste HTTP com `app.inject` | `src/http/test/error-handler.spec.ts` | Mesmo formato para o spec do middleware |
| Repositórios in-memory | `src/repositories/in-memory/` | Ganham `user_id` nos registros e nos filtros |
| Zod `z.object` (modo strip) | todos os controllers | Já descarta chaves desconhecidas; `user_id` enviado no corpo nunca chega ao use case |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| PostgreSQL | Migration `add_user_id_tenant`: coluna `user_id` `NOT NULL` com FK para `users` e índice em `clients`, `products`, `bags` e `sales` |
| Frontend | Nenhuma mudança: rotas, payloads e nomes de campo continuam iguais. Mudam só os status de sacola inexistente (404), já registrados como assumption na spec |
| `@fastify/jwt` | Continua registrado para `reply.jwtSign`; o middleware segue usando `jsonwebtoken.verify` (unificar as duas bibliotecas está fora do escopo) |

---

## Components

### ensureAuthenticated (alterado)

- **Purpose**: Validar o token e expor o tenant da requisição.
- **Location**: `src/middlewares/ensure-authenticated.ts`
- **Interfaces**:
  - `ensureAuthenticated(request, reply, done): void`: responde 401 `{ message: 'Invalid token' }` quando o header está ausente, o token é inválido ou o payload não tem `sub` string não vazia; senão grava `request.user_id = payload.sub` e chama `done()`
- **Dependencies**: `jsonwebtoken.verify`, `env.JWT_SECRET` (troca o `process.env.JWT_SECRET` lido direto por `env`, que já é validado)
- **Reuses**: o próprio middleware atual

### Tipagem do request (novo)

- **Purpose**: Declarar `request.user_id` para o TypeScript.
- **Location**: `src/@types/fastify.d.ts`
- **Interfaces**: `declare module 'fastify' { interface FastifyRequest { user_id: string } }`
- **Notes**: Usa `user_id`, e não `request.user`, porque `@fastify/jwt` já declara `request.user` com outro formato.

### Repositórios: novas assinaturas

Toda leitura e escrita recebe `user_id`. As escritas por ID usam `where: { id, user_id }` (where único estendido, GA no Prisma 5), como defesa em profundidade além da checagem no use case.

**`IClientRepository`** (`src/repositories/i-client-repository.ts`)
- `create(data: IClientCreateInput): Promise<Clients>`, com `IClientCreateInput = { name, instagram_name, email, user_id }` (substitui `Prisma.ClientsCreateInput`, que após o schema exige `user: { connect }`)
- `update(data: ClientUpdateInput & { user_id }): Promise<void>`
- `softDelete(id, user_id): Promise<void>`
- `findClient(email, user_id): Promise<Clients | null>`: unicidade de e-mail por loja (TEN-22, TEN-23)
- `findById(id, user_id): Promise<Clients | null>`
- `findAll(user_id): Promise<Clients[]>`

**`IProductRepository`** (`src/repositories/i-products-repository.ts`)
- `create(data: IProductCreateInput): Promise<Product>`, com `IProductCreateInput = { description, price, cost, stock?, stock_type, user_id }`
- `update(data: ProductUpdateInput & { user_id }): Promise<void>`
- `findById(id, user_id)`, `findManyByIds(ids, user_id)`, `softDelete(id, user_id)`
- `findAll({ user_id, is_sold?, search? })`
- **Remove** `updateToSold` e `findProductStockType`: sem nenhum uso fora dos repositórios, e mantê-los exigiria escopo de tenant sem caller que os teste

**`IBagRepository`** (`src/repositories/i-bag-repository.ts`)
- `create({ client_id, user_id })`
- `findActiveBagByClientId(client_id, user_id)`
- `findById(id, user_id)`: o `$queryRaw` ganha `AND b.user_id = ${user_id}` (parametrizado, regra 5 de `database.md`)
- `updateToDelivered(id, user_id)`
- `findAll({ user_id, is_delivered? })`

**`ISalesRepository`** (`src/repositories/i-sales-repository.ts`)
- `ISaleEffect` ganha `user_id` no topo; `insertTransaction` grava `user_id` em cada linha e atualiza produtos com `where: { id, user_id }`
- `insert(data: ISalesCreateInput & { user_id })`: usado só como setup em testes
- `getLastSaleId(user_id)`: `findFirst({ where: { user_id }, orderBy: { sale_id: 'desc' } })` (TEN-20, TEN-21)
- `findSalesByBag(bag_id, user_id)`
- `hasSalesForProduct(product_id)`: sem mudança; o produto já foi resolvido dentro da loja antes da chamada

**`IBagProductsRepository`**: `createMany` sem mudança, porque a sacola e os produtos já foram validados dentro da loja. **Remove** `create`, que não tem uso.

**In-memory**: cada registro guarda `user_id`; todo filtro compara `user_id`, inclusive `getLastSaleId` e `findById` da sacola com `total_amount`.

### Use cases

Todo `XUseCaseRequest` ganha `user_id: string`. Use cases que hoje recebem `id: string` solto passam a receber `{ id, user_id }`.

| Use case | Mudança | Critérios |
| -------- | ------- | --------- |
| `RegisterClientUseCase` | `findClient(email, user_id)`; grava `user_id` | TEN-01, 22, 23 |
| `CreateProductUseCase` | grava `user_id` | TEN-01 |
| `GetAllClientsUseCase`, `GetProductsUseCase`, `GetBagsUseCase` | repassam `user_id` | TEN-03, 04, 05, 25 |
| `GetClientUseCase`, `UpdateClientUseCase`, `DeleteClientUseCase` | `findById(id, user_id)` → `ClientNotFoundError` | TEN-06 |
| `GetProductDetailsUseCase`, `UpdateProductUseCase`, `DeleteProductUseCase` | `findById(id, user_id)` → `ProductNotFoundError` | TEN-07 |
| `GetBagDetailsUseCase` | `null` → **`BagNotFoundError`** (novo) | TEN-08 |
| `UpdateDeliveredBag` | ganha checagem `findById(id, user_id)` antes de `updateToDelivered` → `BagNotFoundError` | TEN-08, 11 |
| `GetSalesByBagUseCase` | **novo construtor** `(salesRepository, bagRepository)`; checa a sacola → `BagNotFoundError` | TEN-09 |
| `GetActiveClientBagUseCase` | **novo construtor** `(bagRepository, clientRepository)`; checa o cliente → `ClientNotFoundError` | TEN-10 |
| `CreateBagUseCase` | **novo construtor** `(bagRepository, clientRepository)`; cliente ausente ou com `deleted_at` → `ClientNotFoundError` antes de criar | TEN-12, 13 |
| `InsertSalesUseCase` | **novo construtor** `(salesRepository, productRepository, clientRepository, bagRepository)`; valida cliente → sacola → produtos (`findManyByIds(ids, user_id)`) antes de escrever; `getLastSaleId(user_id)` | TEN-14, 15, 16, 20, 21 |
| `InsertProductsInBagUseCase` | **novo construtor** inclui `clientRepository`; checa o cliente antes da sacola ativa (hoje um cliente de outra loja cairia em 409 "no active bag") | TEN-17, 18, 19 |

### BagNotFoundError (novo)

- **Location**: `src/use-cases/errors/bag-not-found-error.ts`
- **Message**: `'Bag not found'`, no mesmo formato de `ClientNotFoundError`

### Controllers

- Todos os controllers protegidos passam `user_id: request.user_id` ao use case.
- `create-bag`, `insert-sales`, `insert-products-bag` e `get-client-active-bag` mapeiam `ClientNotFoundError` e `BagNotFoundError` → 404.
- `get-bag-details`, `update-delivered-bag` e `get-sales-by-bag` trocam o `catch` genérico (409/400) por `instanceof BagNotFoundError` → 404 e relançam o resto para o `errorHandler`, no padrão já adotado em `insertProductsInBag`.

---

## Data Models

```prisma
model User {
  id            String   @id @default(uuid())
  // ...campos atuais
  clients       Clients[]
  products      Product[]
  bags          Bags[]
  sales         Sales[]
}

model Clients {
  // ...campos atuais
  user_id String
  user    User   @relation(fields: [user_id], references: [id])
  @@index([user_id])
}
// Product, Bags e Sales recebem o mesmo par user_id + relação + @@index([user_id])
```

`BagProducts` não recebe `user_id`: a linha só existe ligada a uma sacola, que já pertence a uma loja, e o único caminho de escrita valida sacola e produtos dentro da loja.

Não há unicidade de banco nova. A unicidade de e-mail de cliente já é regra do use case (`findClient`), não constraint, e passa a ser por loja. `sale_id` continua sem constraint, porque a geração atômica segue em Deferred Ideas.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Header ausente, token inválido ou sem `sub` | Middleware responde 401 | `{ message: 'Invalid token' }`; o frontend já trata o 401 indo para o login |
| ID de cliente de outra loja (ou excluído) | `ClientNotFoundError` → 404 | `{ message: 'Client not found' }` |
| ID de produto de outra loja (ou excluído) | `ProductNotFoundError` → 404 | `{ message: 'Product not found' }` |
| ID de sacola de outra loja ou inexistente | `BagNotFoundError` → 404 | `{ message: 'Bag not found' }` |
| `user_id` enviado no corpo/query | Descartado pelo Zod (strip) e nunca lido | Nenhum; a requisição segue na loja do token |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| ------- | -------------------- | ------ | ---------- |
| Esquecer o filtro `user_id` em um método vaza dados entre lojas | todos os `src/repositories/prisma/*.ts` | Vazamento silencioso; os testes in-memory não pegam um erro só no Prisma | `user_id` obrigatório na assinatura da interface: o TypeScript recusa a chamada sem ele. A implementação Prisma é revisada método a método numa task própria, e o Verifier confere cada `where` |
| `$queryRaw` não é checado pelo tipo | `src/repositories/prisma/bag-repository.ts:36` | Sacola de outra loja com `total_amount` exposto | `AND b.user_id = ${user_id}` parametrizado; citado explicitamente na task e na verificação |
| Banco de dev com linhas existentes faz a migration `NOT NULL` falhar | `prisma/migrations/` | `migrate dev` aborta localmente | Produção está limpa (decisão do usuário). Em dev, `npx prisma migrate reset` antes de aplicar, executado só com o seu OK por ser destrutivo |
| Respostas passam a incluir `user_id` | `findAll`/`findById` devolvem o model inteiro | Campo novo na resposta; TEN-26 diz "campos de resposta inalterados" | Decidido: aceito como campo aditivo; TEN-26 reescrito para proibir só remoção ou renomeação |
| `GetClientUseCase` devolve cliente excluído logicamente | `src/use-cases/get-client-use-case.ts` | Inconsistente com update/delete, que respondem 404 | Fora do escopo do multi-tenant (já era assim antes); registrar em Deferred Ideas |
| Corrida no `sale_id` por loja | `src/use-cases/insert-sales-use-case.ts` | Duas vendas simultâneas da mesma loja podem repetir o número | Já existia com a sequência global; o risco cai, porque o escopo agora é uma loja. Segue em Deferred Ideas |
| Middleware lê `process.env.JWT_SECRET` direto | `src/middlewares/ensure-authenticated.ts:4` | Segredo não validado pelo schema de env | Trocar por `env.JWT_SECRET` na mesma task do middleware |
| Specs atuais quebram com as assinaturas novas | `src/use-cases/test/*.spec.ts` | Suíte vermelha durante a migração | Cada task atualiza os specs do use case que altera, no mesmo commit |

---

## Tech Decisions

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Como o tenant chega ao banco | `user_id` explícito em todo método de repositório | Escolha do usuário; o filtro fica visível e testável pelo in-memory |
| Onde fica o tenant no request | `request.user_id` | `request.user` já pertence ao `@fastify/jwt` |
| Escrita por ID | `where: { id, user_id }` | Defesa em profundidade: mesmo que um use case esqueça a checagem, o Prisma não altera registro de outra loja |
| Ordem de validação em `POST /sales` | cliente → sacola → produtos | Determinística, para que o teste de cada 404 seja inequívoco |
| `BagProducts` sem `user_id` | Escopo herdado da sacola | Evita coluna redundante; o único caminho de escrita já valida a posse |
| Métodos mortos | Remover `updateToSold`, `findProductStockType`, `IBagProductsRepository.create` | Mantê-los exigiria escopo de tenant sem nenhum caller |

Decisão de projeto registrada em `.specs/STATE.md` como **AD-004**.
