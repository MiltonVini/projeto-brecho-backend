# Multi-Tenant Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/multi-tenant/design.md`
**Status**: Done
**Approved**: 2026-12-05 - user: "Aprovado, pode executar!"
**Build**: `npm run build; npx tsc --noEmit; npx eslint src --ext .ts`
**Run unit**: `npx vitest run --reporter=verbose`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `.claude/rules/testing.md`, `.claude/rules/architecture.md`, `vitest.config.mjs`, `src/http/test/error-handler.spec.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Use case | unit (in-memory repositories) | 1:1 com os critérios TEN; cada recusa por outra loja testa a resposta **e** a ausência de escrita; IDs via `randomUUID()`; dois `user_id` no mesmo repositório | `src/use-cases/test/*.spec.ts` | `npx vitest run` |
| Middleware / HTTP plumbing | unit com `fastify().inject` | 401 para token sem `sub`; `request.user_id` vindo do token mesmo com `user_id` no corpo/query; rotas do contrato registradas | `src/http/test/*.spec.ts`, `src/middlewares/test/*.spec.ts` | `npx vitest run` |
| Repository in-memory | coberto pelos specs de use case | Filtra por `user_id` em todo método, espelhando o Prisma | - | `npx vitest run` |
| Repository Prisma | none (sem banco de teste, `testing.md`) | Revisão método a método do `where user_id`; o Verifier confere | - | build gate |
| Controller | none (sem e2e, `testing.md`) | Mapeamento `instanceof` → 404; tipado | - | build gate |
| Schema / migration | none | `prisma generate` + build gate | - | build gate |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Toda task de T2 a T11 | `npx vitest run` |
| Build | Fim de T1 (só `npx prisma generate`), e T12 + fim da feature | `npx prisma generate; npm run build; npx tsc --noEmit; npx eslint src --ext .ts; npx vitest run` |

> **`tsc` fica vermelho entre T1 e T9.** Depois do T1 os tipos gerados pelo Prisma exigem `user_id`, e cada repositório só volta a tipar quando a sua task termina. O Vitest não faz checagem de tipos, então o gate rápido continua valendo por task. O Build completo (com `tsc`) é exigido a partir do T9 e no fim da feature. Esse é o custo da abordagem de `user_id` explícito: a interface muda antes dos callers.

---

## Execution Plan

### Phase 1: Foundation

```
T1 → T2
```

### Phase 2: Clientes e produtos

```
T3 → T4
```

### Phase 3: Sacolas

```
T5 → T6 → T7 → T8
```

### Phase 4: Vendas e contrato

```
T9 → T10 → T11 → T12
```

---

## Task Breakdown

#### Phase 1 tasks

### T1: ✅ Schema e migration com `user_id`

**What**: Acrescentar `user_id` (`NOT NULL`, FK para `users`, `@@index([user_id])`) em `Clients`, `Product`, `Bags` e `Sales`, as relações inversas em `User`, e gerar a migration `add_user_id_tenant`.
**Where**: `prisma/schema.prisma`
**Depends on**: None
**Reuses**: padrão de relação de `Bags.client`
**Requirement**: TEN-01

**Done when**:

- [x] Schema conforme a seção Data Models do design
- [x] SQL da migration gerado **sem tocar no banco**, com `npx prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma --script` (ou `--from-schema-datamodel` com o schema anterior), salvo em `prisma/migrations/<timestamp>_add_user_id_tenant/migration.sql`
- [x] `npx prisma generate` passa
- [x] `npx vitest run` continua com 41 testes passando (in-memory ainda sem `user_id`; o `tsc` fica vermelho, como descrito no gate)
- [x] Aplicar a migration no banco de dev **não** faz parte da task: é feito pelo usuário, ou com o OK explícito dele (`migrate reset` é destrutivo)

**Tests**: none
**Gate**: build (só `npx prisma generate`)
**Commit**: `feat(prisma): add user_id tenant column to clients, products, bags and sales`

---

### T2: ✅ Middleware expõe o tenant em `request.user_id`

**What**: `ensureAuthenticated` lê o payload do `verify`, responde 401 quando falta `sub`, grava `request.user_id` e passa a usar `env.JWT_SECRET`; declarar `user_id` em `FastifyRequest`.
**Where**: `src/middlewares/ensure-authenticated.ts` (+ declaração de tipo e spec do middleware)
**Depends on**: T1
**Reuses**: `src/http/test/error-handler.spec.ts` (formato com `app.inject`)
**Requirement**: TEN-02, TEN-24

**Done when**:

- [x] Token assinado sem `sub` → 401 `{ message: 'Invalid token' }`
- [x] Token com `sub` → a rota de teste lê `request.user_id` igual ao `sub`, mesmo com `user_id` diferente no corpo e na query
- [x] Header ausente e token inválido continuam 401 (comportamento atual)
- [x] Gate rápido passa; 41 + novos testes

**Tests**: unit
**Gate**: quick
**Commit**: `feat(auth): expose authenticated user id as tenant on request`

---

#### Phase 2 tasks

### T3: ✅ Clientes com escopo de loja

**What**: `IClientRepository` com `user_id` em todos os métodos (Prisma com `where: { id, user_id }` nas escritas, in-memory espelhando); `RegisterClient`, `GetAllClients`, `GetClient`, `UpdateClient` e `DeleteClient` recebem `user_id`; os controllers passam `request.user_id`; os specs existentes são atualizados.
**Where**: `src/repositories/i-client-repository.ts` (+ prisma, in-memory, 5 use cases, 5 controllers, specs)
**Depends on**: T2
**Reuses**: `ClientNotFoundError`, `ClientAlreadyExists`
**Requirement**: TEN-01, TEN-03, TEN-06, TEN-22, TEN-23, TEN-25

**Done when**:

- [x] Cliente criado guarda o `user_id` informado
- [x] `findAll` devolve só clientes da loja; loja nova recebe lista vazia
- [x] Get, update e delete de cliente de outra loja → `ClientNotFoundError`, e o cliente de origem fica inalterado
- [x] Mesmo e-mail em outra loja é aceito; mesmo e-mail na própria loja → `ClientAlreadyExists`
- [x] `DeleteClientUseCase` passa `user_id` a `findActiveBagByClientId` só depois do T5; até lá, a chamada atual se mantém
- [x] Gate rápido passa, sem nenhum teste removido

**Tests**: unit
**Gate**: quick
**Commit**: `feat(clients): scope clients by tenant`

---

### T4: ✅ Produtos com escopo de loja

**What**: `IProductRepository` com `user_id` (remove `updateToSold` e `findProductStockType`); `CreateProduct`, `GetProducts`, `GetProductDetails`, `UpdateProduct` e `DeleteProduct` recebem `user_id`; `InsertSales` e `InsertProductsInBag` recebem `user_id` no request e chamam `findManyByIds(ids, user_id)`; os controllers passam `request.user_id`.
**Where**: `src/repositories/i-products-repository.ts` (+ prisma, in-memory, 7 use cases, 7 controllers, specs)
**Depends on**: T3
**Reuses**: `ProductNotFoundError`
**Requirement**: TEN-01, TEN-04, TEN-07, TEN-14, TEN-15, TEN-17, TEN-25

**Done when**:

- [x] Produto criado guarda o `user_id` informado
- [x] Listagem só da loja; loja nova recebe lista vazia
- [x] Detalhe, update e delete de produto de outra loja → `ProductNotFoundError`, com o produto inalterado
- [x] Venda com produto de outra loja → `ProductNotFoundError`; nenhuma linha em `sales`, e `stock`/`is_sold` de todos os produtos (os da loja e o da outra) inalterados
- [x] Inserção em sacola com produto de outra loja → `ProductNotFoundError`
- [x] Gate rápido passa, sem nenhum teste removido

**Tests**: unit
**Gate**: quick
**Commit**: `feat(products): scope products by tenant`

---

#### Phase 3 tasks

### T5: ✅ Sacolas com escopo de loja e `BagNotFoundError`

**What**: `IBagRepository` com `user_id` (o `$queryRaw` ganha `AND b.user_id = ${user_id}`); criar `BagNotFoundError`; `GetBags`, `GetBagDetails` e `UpdateDeliveredBag` recebem `user_id`, e os dois últimos lançam `BagNotFoundError`; os demais callers (`CreateBag`, `DeleteClient`, `InsertProductsInBag`, `GetActiveClientBag`) passam `user_id`; os controllers `get-bag-details` e `update-delivered-bag` trocam o `catch` genérico por 404 `BagNotFoundError` e relançam o resto.
**Where**: `src/repositories/i-bag-repository.ts` (+ prisma, in-memory, erro, use cases, controllers, specs)
**Depends on**: T4
**Reuses**: padrão de `src/http/controllers/bags/insert-products-bag.ts` (`instanceof` + `throw error`)
**Requirement**: TEN-05, TEN-08, TEN-11, TEN-25

**Done when**:

- [x] Listagem de sacolas só da loja; loja nova recebe lista vazia
- [x] Detalhe de sacola de outra loja → `BagNotFoundError` ("Bag not found")
- [x] Entrega de sacola de outra loja → `BagNotFoundError`, com `is_delivered` e `delivered_at` inalterados
- [x] Specs novos `get-all-bags`, `get-bag-details` e `update-delivered-bag` criados
- [x] Gate rápido passa, sem nenhum teste removido

**Tests**: unit
**Gate**: quick
**Commit**: `feat(bags): scope bags by tenant`

---

### T6: ✅ Criar sacola só para cliente da loja

**What**: `CreateBagUseCase` recebe `IClientRepository`; cliente ausente, de outra loja ou excluído → `ClientNotFoundError` antes de criar; grava `user_id`; o controller mapeia 404.
**Where**: `src/use-cases/create-bag-use-case.ts` (+ controller, spec)
**Depends on**: T5
**Reuses**: `ClientNotFoundError`
**Requirement**: TEN-01, TEN-12, TEN-13

**Done when**:

- [x] Sacola criada guarda o `user_id` informado
- [x] `client_id` de outra loja → `ClientNotFoundError`, e nenhuma sacola nova é criada
- [x] A regra de uma sacola ativa por cliente continua testada
- [x] Gate rápido passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(bags): reject bag creation for clients of another tenant`

---

### T7: ✅ Sacola ativa só de cliente da loja

**What**: `GetActiveClientBagUseCase` recebe `IClientRepository`; cliente de outra loja → `ClientNotFoundError`; o controller mapeia 404.
**Where**: `src/use-cases/get-client-active-bag-use-case.ts` (+ controller, spec novo)
**Depends on**: T6
**Reuses**: `ClientNotFoundError`
**Requirement**: TEN-10

**Done when**:

- [x] Cliente de outra loja → `ClientNotFoundError`
- [x] Cliente da loja com sacola ativa → a sacola é devolvida
- [x] Gate rápido passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(bags): check client tenant when reading active bag`

---

### T8: ✅ Inserção em sacola só com cliente da loja

**What**: `InsertProductsInBagUseCase` recebe `IClientRepository` e checa o cliente antes da sacola ativa; o controller mapeia `ClientNotFoundError` → 404.
**Where**: `src/use-cases/insert-products-bag.ts` (+ controller, spec)
**Depends on**: T7
**Reuses**: `ClientNotFoundError`
**Requirement**: TEN-18, TEN-19

**Done when**:

- [x] `client_id` de outra loja → `ClientNotFoundError` (e não mais 409 "no active bag")
- [x] Recusa por cliente ou produto de outra loja não grava nada em `bag_products`
- [x] Gate rápido passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(bags): check client tenant when inserting products in bag`

---

#### Phase 4 tasks

### T9: ✅ Vendas com escopo de loja e `sale_id` por loja

**What**: `ISalesRepository` com `user_id` (`ISaleEffect.user_id`, `insert`, `getLastSaleId(user_id)`, `findSalesByBag(bag_id, user_id)`); `InsertSalesUseCase` grava `user_id` e numera por loja; remover `IBagProductsRepository.create`.
**Where**: `src/repositories/i-sales-repository.ts` (+ prisma, in-memory, use case, spec)
**Depends on**: T8
**Reuses**: `insertTransaction` (AD-001)
**Requirement**: TEN-01, TEN-20, TEN-21

**Done when**:

- [x] Linhas de venda guardam o `user_id` informado
- [x] Primeira venda de uma loja recebe `sale_id` 1 mesmo com vendas de outra loja
- [x] Próxima venda = maior `sale_id` da loja + 1
- [x] Build completo passa (`tsc` volta a ficar verde aqui)

**Tests**: unit
**Gate**: build
**Commit**: `feat(sales): scope sales by tenant with per-tenant sale_id`

---

### T10: ✅ Vendas de sacola só da loja

**What**: `GetSalesByBagUseCase` recebe `IBagRepository` e checa a sacola → `BagNotFoundError`; o controller troca o `catch` genérico (400) por 404 e relança o resto.
**Where**: `src/use-cases/get-sales-by-bag-use-case.ts` (+ controller, spec novo)
**Depends on**: T9
**Reuses**: `BagNotFoundError` (T5)
**Requirement**: TEN-09

**Done when**:

- [x] `bag_id` de outra loja → `BagNotFoundError`
- [x] Sacola da loja → devolve as vendas dela
- [x] Gate rápido passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(sales): check bag tenant when listing bag sales`

---

### T11: ✅ Venda só com cliente e sacola da loja

**What**: `InsertSalesUseCase` recebe `IClientRepository` e `IBagRepository` e valida cliente → sacola antes dos produtos; o controller mapeia `ClientNotFoundError` e `BagNotFoundError` → 404.
**Where**: `src/use-cases/insert-sales-use-case.ts` (+ controller, spec)
**Depends on**: T10
**Reuses**: fase de validação existente
**Requirement**: TEN-16

**Done when**:

- [x] `client_id` de outra loja → `ClientNotFoundError`, sem nenhuma linha em `sales`
- [x] `bag_id` de outra loja → `BagNotFoundError`, sem nenhuma linha em `sales`
- [x] Gate rápido passa

**Tests**: unit
**Gate**: quick
**Commit**: `feat(sales): check client and bag tenant when inserting sales`

---

### T12: ✅ Rotas do contrato preservadas

**What**: Spec HTTP que monta o `app` e confere que todas as rotas de `.claude/rules/api-contract.md` continuam registradas com o mesmo método e caminho.
**Where**: `src/http/test/routes-contract.spec.ts`
**Depends on**: T11
**Reuses**: `app.hasRoute` do Fastify
**Requirement**: TEN-26

**Done when**:

- [x] Uma asserção por rota do contrato (públicas e protegidas)
- [x] Build completo passa

**Tests**: unit
**Gate**: build
**Commit**: `test(api): assert api contract routes are preserved`

---

## Checks

**C1** - Cliente criado guarda o `user_id` de quem criou (TEN-01, AC 1)
Proof: run unit | ✓ RegisterClientUseCase > stores the tenant user_id on the created client

**C2** - Produto criado guarda o `user_id` de quem criou (TEN-01, AC 1)
Proof: run unit | ✓ CreateProductUseCase > stores the tenant user_id on the created product

**C3** - Sacola criada guarda o `user_id` de quem criou (TEN-01, AC 1)
Proof: run unit | ✓ CreateBagUseCase > stores the tenant user_id on the created bag

**C4** - Linhas de venda guardam o `user_id` de quem vendeu (TEN-01, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > stores the tenant user_id on every sale row

**C5** - `request.user_id` vem do `sub` do token mesmo com outro `user_id` no corpo e na query (TEN-02, AC 2)
Proof: run unit | ✓ ensureAuthenticated > takes user_id from the token sub ignoring body and query

**C6** - Listagem de clientes devolve só clientes da loja do token (TEN-03, AC 3)
Proof: run unit | ✓ GetAllClientsUseCase > lists only clients of the tenant

**C7** - Listagem de produtos devolve só produtos da loja do token (TEN-04, AC 4)
Proof: run unit | ✓ GetProductsUseCase > lists only products of the tenant

**C8** - Listagem de sacolas devolve só sacolas da loja do token (TEN-05, AC 5)
Proof: run unit | ✓ GetBagsUseCase > lists only bags of the tenant

**C9** - Consulta de cliente de outra loja responde "Client not found" (TEN-06, AC 6)
Proof: run unit | ✓ GetClientUseCase > rejects a client of another tenant with ClientNotFoundError

**C10** - Update de cliente de outra loja é recusado e não altera o cliente (TEN-06, AC 6)
Proof: run unit | ✓ UpdateClientUseCase > rejects a client of another tenant and keeps it unchanged

**C11** - Delete de cliente de outra loja é recusado e não preenche `deleted_at` (TEN-06, AC 6)
Proof: run unit | ✓ DeleteClientUseCase > rejects a client of another tenant and keeps it undeleted

**C12** - Detalhe de produto de outra loja responde "Product not found" (TEN-07, AC 7)
Proof: run unit | ✓ GetProductDetailsUseCase > rejects a product of another tenant with ProductNotFoundError

**C13** - Update de produto de outra loja é recusado e não altera o produto (TEN-07, AC 7)
Proof: run unit | ✓ UpdateProductUseCase > rejects a product of another tenant and keeps it unchanged

**C14** - Delete de produto de outra loja é recusado e não preenche `deleted_at` (TEN-07, AC 7)
Proof: run unit | ✓ DeleteProductUseCase > rejects a product of another tenant and keeps it undeleted

**C15** - Detalhe de sacola de outra loja responde "Bag not found" (TEN-08, AC 8)
Proof: run unit | ✓ GetBagDetailsUseCase > rejects a bag of another tenant with BagNotFoundError

**C16** - Entrega de sacola de outra loja responde "Bag not found" (TEN-08, AC 8)
Proof: run unit | ✓ UpdateDeliveredBag > rejects a bag of another tenant with BagNotFoundError

**C17** - Vendas de sacola de outra loja respondem "Bag not found" (TEN-09, AC 9)
Proof: run unit | ✓ GetSalesByBagUseCase > rejects a bag of another tenant with BagNotFoundError

**C18** - Sacola ativa de cliente de outra loja responde "Client not found" (TEN-10, AC 10)
Proof: run unit | ✓ GetActiveClientBagUseCase > rejects a client of another tenant with ClientNotFoundError

**C19** - Entrega recusada mantém `is_delivered` falso e `delivered_at` nulo (TEN-11, AC 11)
Proof: run unit | ✓ UpdateDeliveredBag > keeps is_delivered and delivered_at unchanged when the bag belongs to another tenant

**C20** - Criar sacola para cliente de outra loja responde "Client not found" (TEN-12, AC 1)
Proof: run unit | ✓ CreateBagUseCase > rejects a client of another tenant with ClientNotFoundError

**C21** - Criar sacola para cliente de outra loja não grava sacola (TEN-13, AC 2)
Proof: run unit | ✓ CreateBagUseCase > creates no bag when the client belongs to another tenant

**C22** - Venda com produto de outra loja responde "Product not found" (TEN-14, AC 3)
Proof: run unit | ✓ InsertSalesUseCase > rejects a product of another tenant with ProductNotFoundError

**C23** - Venda com produto de outra loja não grava venda nem altera `stock`/`is_sold` de nenhum produto (TEN-15, AC 4)
Proof: run unit | ✓ InsertSalesUseCase > persists nothing and keeps every product unchanged when a product belongs to another tenant

**C24** - Venda com `client_id` de outra loja responde "Client not found" sem gravar (TEN-16, AC 5)
Proof: run unit | ✓ InsertSalesUseCase > rejects a client of another tenant and persists no sale

**C25** - Venda com `bag_id` de outra loja responde "Bag not found" sem gravar (TEN-16, AC 5)
Proof: run unit | ✓ InsertSalesUseCase > rejects a bag of another tenant and persists no sale

**C26** - Inserção em sacola com produto de outra loja responde "Product not found" (TEN-17, AC 6)
Proof: run unit | ✓ InsertProductsInBagUseCase > rejects a product of another tenant with ProductNotFoundError

**C27** - Inserção em sacola com cliente de outra loja responde "Client not found" (TEN-18, AC 7)
Proof: run unit | ✓ InsertProductsInBagUseCase > rejects a client of another tenant with ClientNotFoundError

**C28** - Inserção recusada por cliente ou produto de outra loja não grava em `bag_products` (TEN-19, AC 8)
Proof: run unit | ✓ InsertProductsInBagUseCase > creates no bag product when client or product belongs to another tenant

**C29** - Primeira venda de uma loja recebe `sale_id` 1 mesmo com vendas de outra loja (TEN-20, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > starts sale_id at 1 for a tenant with no sales

**C30** - Nova venda recebe o maior `sale_id` da loja + 1, ignorando outras lojas (TEN-21, AC 2)
Proof: run unit | ✓ InsertSalesUseCase > increments sale_id from the highest sale of the same tenant

**C31** - Cliente com e-mail já usado em outra loja é criado (TEN-22, AC 3)
Proof: run unit | ✓ RegisterClientUseCase > allows the same email in another tenant

**C32** - Cliente com e-mail já usado na própria loja é recusado com `ClientAlreadyExists` (TEN-23, AC 4)
Proof: run unit | ✓ RegisterClientUseCase > rejects a duplicated email in the same tenant

**C33** - Token válido sem `sub` responde 401 "Invalid token" (TEN-24, AC 1)
Proof: run unit | ✓ ensureAuthenticated > responds 401 when the token has no sub

**C34** - Loja nova lista clientes vazios (TEN-25, AC 2)
Proof: run unit | ✓ GetAllClientsUseCase > returns an empty list for a new tenant

**C35** - Loja nova lista produtos vazios (TEN-25, AC 2)
Proof: run unit | ✓ GetProductsUseCase > returns an empty list for a new tenant

**C36** - Loja nova lista sacolas vazias (TEN-25, AC 2)
Proof: run unit | ✓ GetBagsUseCase > returns an empty list for a new tenant

**C37** - Todas as rotas do contrato continuam registradas com o mesmo método e caminho (TEN-26, AC 3)
Proof: run unit | ✓ api contract routes > registers every route of the api contract

**C38** - Venda com cliente excluído logicamente da própria loja responde "Client not found" sem gravar (TEN-27, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > rejects a deleted client of the tenant and persists no sale

**C39** - Sacola ativa de cliente excluído logicamente responde "Client not found" (TEN-27, AC 1)
Proof: run unit | ✓ GetActiveClientBagUseCase > rejects a deleted client of the tenant with ClientNotFoundError

**C40** - Inserção em sacola com cliente excluído logicamente responde "Client not found" (TEN-27, AC 1)
Proof: run unit | ✓ InsertProductsInBagUseCase > rejects a deleted client of the tenant with ClientNotFoundError

**C41** - Criar sacola para cliente excluído logicamente responde "Client not found" (TEN-27, AC 1)
Proof: run unit | ✓ CreateBagUseCase > rejects a deleted client of the tenant with ClientNotFoundError

**C42** - Token com `sub` numérico ou vazio responde 401 "Invalid token" (TEN-24, AC 1)
Proof: run unit | ✓ ensureAuthenticated > responds 401 when the token sub is not a non-empty string

**C43** - Cada `POST` do contrato exige exatamente os campos de corpo do contrato (TEN-26, AC 3)
Proof: run unit | ✓ api contract routes > requires the contract body fields on every POST route

---

## Handoff

**Settled mid-build:** none
**Dispatched:** Verifier round 1 at `5243f36` - returned (FAIL, 5 findings, all closed at 31ae9c3) (screens sub-agent not needed: no criterion cites a capture)
**Walked:** none

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4

Phase 1:  T1 ------→ T2
Phase 2:  T3 ------→ T4
Phase 3:  T5 ------→ T6 ------→ T7 ------→ T8
Phase 4:  T9 ------→ T10 -----→ T11 -----→ T12
```

12 tasks → 2 batches (Phases 1–3 = 8 tasks, Phase 4 = 4 tasks). A oferta de sub-agentes é feita no início do Execute.
