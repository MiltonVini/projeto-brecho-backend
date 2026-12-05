# Backend Stabilization Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, the walk, check_proofs, the Verifier and the screens sub-agent).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/backend-stabilization/design.md`
**Status**: Done
**Approved**: 2026-11-28 - user: "Pode iniciar! Execução inline"
**Build**: `npm run build; npx eslint src --ext .ts`
**Run unit**: `npx vitest run --reporter=verbose`

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `.claude/rules/testing.md`, `.claude/rules/architecture.md`, `vitest.config.mjs`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Use case (regra de negócio) | unit | Todas as ramificações; 1:1 com os ACs da spec; cada edge case listado | `src/use-cases/test/*.spec.ts` | `npx vitest run --reporter=verbose` |
| Error handler HTTP | unit | Caminho de erro previsto e não previsto, via `app.inject()` sem banco | `src/http/test/*.spec.ts` | `npx vitest run --reporter=verbose` |
| Repositório in-memory | unit (exercitado pelos testes de use case) | Espelha o comportamento do repositório Prisma que os ACs exigem | `src/repositories/in-memory/*.ts` | `npx vitest run --reporter=verbose` |
| Repositório Prisma | none | build gate — `.claude/rules/testing.md` registra que não há banco de teste configurado | - | build gate only |
| Controller e rotas | none | build gate — `.claude/rules/testing.md` registra que não há infraestrutura e2e; o mapeamento erro→status é julgado na verificação | - | build gate only |
| Schema e migração Prisma | none | build gate | - | build gate only |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Após tasks com testes unitários | `npx tsc --noEmit && npx vitest run --reporter=verbose` |
| Full | Igual ao Quick — o projeto não tem suíte e2e | `npx tsc --noEmit && npx vitest run --reporter=verbose` |
| Build | Após conclusão de fase ou tasks sem teste | `npm run build && npx eslint src --ext .ts && npx tsc --noEmit && npx vitest run` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Fundação

Corrige o que impede checagem de tipos e prepara o schema.

```
T1 → T2 → T3
```

### Phase 2: Venda confiável

Reescreve a venda para validar antes de gravar e dar baixa de estoque.

```
T3 → T4 → T5 → T6 → T7
```

### Phase 3: Produtos

Edição, exclusão lógica e busca.

```
T7 → T8 → T9 → T10 → T11
```

### Phase 4: Clientes

Edição e exclusão lógica com bloqueio por sacola ativa.

```
T11 → T12 → T13 → T14
```

### Phase 5: Integridade da sacola

Acrescentada durante a execução, a pedido do usuário. Depende apenas de T7 e foi executada logo após a Fase 2.

```
T7 → T15
```

### Phase 6: Fechamento da verificação

Passe único de correção dos achados do Verifier.

```
T15 → T16
```

---

## Task Breakdown

### T1: ✅ Corrigir InMemoryProductRepository e realocar ProductUpdateInput

**What**: Corrigir os 10 erros de tipo do repositório in-memory de produtos e mover `ProductUpdateInput` para a interface de produtos.
**Where**: `src/repositories/in-memory/in-memory-products-repository.ts`
**Depends on**: None
**Reuses**: Forma dos demais repositórios in-memory
**Requirement**: STAB-11

**Done when**:

- [x] `update()` usa `findIndex()` e compara índice numérico, deixando de comparar objeto com `>= 0`
- [x] `create()` monta um `Product` completo, com `updated_at` e `Decimal` corretos
- [x] `ProductUpdateInput` passa a ser declarado em `src/repositories/i-products-repository.ts` e os importadores são ajustados
- [x] `npx tsc --noEmit` sai com 0 erros no projeto inteiro
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 6 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick

**Commit**: `fix(repositories): corrige tipos e update do repositorio in-memory de produtos`

---

### T2: ✅ Extrair e corrigir o error handler global

**What**: Mover o error handler de `app.ts` para módulo próprio e fazer com que responda HTTP 500 quando o erro não é `ZodError`.
**Where**: `src/http/error-handler.ts`
**Depends on**: T1
**Reuses**: Tratamento de `ZodError` já existente em `src/app.ts`
**Requirement**: STAB-01

**Done when**:

- [x] `errorHandler` exportado de `src/http/error-handler.ts` e registrado em `src/app.ts`
- [x] `ZodError` continua respondendo 400 com `{ message: 'Validation error.', issues }`
- [x] Erro não previsto responde 500 com `{ message: 'Internal server error.' }`
- [x] Spec `src/http/test/error-handler.spec.ts` criada, usando `app.inject()` contra uma rota de teste que lança, sem tocar o banco
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 8 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick

**Commit**: `fix(http): error handler global responde 500 em erro nao previsto`

---

### T3: ✅ Migração deleted_at em products e clients

**What**: Acrescentar a coluna opcional `deleted_at` aos modelos `Product` e `Clients` e gerar a migração.
**Where**: `prisma/schema.prisma`
**Depends on**: T2
**Reuses**: Padrão das migrações existentes em `prisma/migrations/`
**Requirement**: STAB-14

**Done when**:

- [x] `deleted_at DateTime?` presente em `Product` e em `Clients`
- [x] Migração escrita à mão em `prisma/migrations/20261129004900_add_deleted_at_to_products_and_clients/` e aplicada com `prisma migrate deploy`; `migrate dev` não rodou porque o Postgres estava em loop de restart (dados PG16 x imagem PG18), resolvido fixando a imagem em `bitnamilegacy/postgresql:16`
- [x] `npx prisma generate` executado e os tipos refletem a coluna
- [x] Gate check passes: `npm run build && npx eslint src --ext .ts && npx tsc --noEmit && npx vitest run`
- [x] Test count: 8 tests pass (no silent deletions)

**Tests**: none
**Gate**: build

**Commit**: `feat(prisma): adiciona deleted_at em products e clients`

---

### T4: ✅ Contratos de leitura em lote e de venda transacional

**What**: Declarar `findManyByIds` e `ISaleEffect`/`insertTransaction` nas interfaces e implementá-los no Prisma.
**Where**: `src/repositories/prisma/sales-repository.ts`
**Depends on**: T3
**Reuses**: `findById` e `insert` existentes nas implementações Prisma
**Requirement**: STAB-06

**Done when**:

- [x] `findManyByIds(ids: string[]): Promise<Product[]>` na interface de produtos e no repositório Prisma, ignorando `deleted_at` preenchido
- [x] `ISaleEffect` com `rows` e `updates` declarado em `src/repositories/i-sales-repository.ts`
- [x] `insertTransaction(effect: ISaleEffect): Promise<void>` na interface de vendas
- [x] Implementação Prisma envolve as linhas de venda e as atualizações de produto num único `prisma.$transaction`
- [x] `findManyByIds` também implementado no repositório in-memory de produtos (merge backward: sem isso o `implements` quebra e o gate do T4 fica vermelho)
- [x] Gate check passes: `npm run build && npx eslint src --ext .ts && npx tsc --noEmit && npx vitest run`
- [x] Test count: 8 tests pass (no silent deletions)

**Tests**: none
**Gate**: build

**Commit**: `feat(repositories): leitura em lote e metodo transacional de venda`

---

### T5: ✅ Reescrever InsertSalesUseCase com validação prévia

**What**: Validar toda a lista de produtos antes de qualquer escrita e persistir por uma única chamada transacional.
**Where**: `src/use-cases/insert-sales-use-case.ts`
**Depends on**: T4
**Reuses**: `getLastSaleId()` existente; padrão de erros de `src/use-cases/errors/`
**Requirement**: STAB-04

**Done when**:

- [x] `ProductAlreadySoldError` criado em `src/use-cases/errors/product-already-sold-error.ts` com a mensagem "Product already sold."
- [x] `src/repositories/in-memory/in-memory-sales-repository.ts` criado implementando a interface inteira, com `insertTransaction` aplicando o efeito de uma vez e contando as chamadas
- [x] `findManyByIds` implementado no repositório in-memory de produtos (antecipado em T4)
- [x] O use case lê os produtos uma única vez e lança `ProductNotFoundError` ou `ProductAlreadySoldError` antes de qualquer escrita
- [x] A persistência acontece em uma única chamada a `insertTransaction`
- [x] Spec `src/use-cases/test/insert-sales-use-case.spec.ts` criada cobrindo STAB-04, STAB-05 e STAB-06
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 11 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick

**Commit**: `fix(sales): valida a venda inteira antes de gravar`

---

### T6: ✅ Baixa de estoque para produtos de múltiplas unidades

**What**: Calcular no efeito da venda a redução de estoque e a marcação de vendido, bloqueando saldo insuficiente.
**Where**: `src/use-cases/insert-sales-use-case.ts`
**Depends on**: T5
**Reuses**: Efeito e validação prévia criados em T5
**Requirement**: STAB-07

**Done when**:

- [x] `InsufficientStockError` criado em `src/use-cases/errors/insufficient-stock-error.ts` com a mensagem "Insufficient stock."
- [x] Produto `multiple` tem `stock` reduzido em uma unidade por item vendido
- [x] Produto `multiple` cujo `stock` chega a 0 recebe `is_sold` verdadeiro
- [x] Produto `multiple` com `stock` 0 na venda lança `InsufficientStockError` antes de qualquer escrita
- [x] Nenhum efeito calculado produz `stock` negativo
- [x] Spec de venda estendida cobrindo STAB-07, STAB-08, STAB-09 e STAB-10
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 16 tests pass (plano previa 15; +1 pelo edge case da peça única listada duas vezes, que a spec lista em Edge Cases)

**Tests**: unit
**Gate**: quick

**Commit**: `feat(sales): baixa de estoque para produtos de multiplas unidades`

---

### T7: ✅ Inserção em sacola falha explicitamente sem sacola ativa

**What**: Fazer `InsertProductsInBagUseCase` lançar erro de domínio quando o cliente não tem sacola ativa, em vez de ignorar em silêncio.
**Where**: `src/use-cases/insert-products-bag.ts`
**Depends on**: T6
**Reuses**: `findActiveBagByClientId` existente; `InMemoryBagRepository`
**Requirement**: STAB-02

**Done when**:

- [x] `ClientHasNoActiveBagError` criado em `src/use-cases/errors/client-has-no-active-bag-error.ts` com a mensagem "Client does not have an active bag."
- [x] O `if (clientActiveBag)` sem alternativa é substituído por lançamento do erro
- [x] `src/repositories/in-memory/in-memory-bag-products-repository.ts` criado para a spec
- [x] Spec `src/use-cases/test/insert-products-bag-use-case.spec.ts` criada cobrindo STAB-02 e STAB-03
- [x] `createBagController` passa a relançar erros não tratados, de modo que o 201 deixe de ser alcançável em falha
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 18 tests pass (plano previa 17; carrega o +1 do T6)
- [x] `insertProductsInBag` deixa de responder 409 por `catch` genérico e passa a relançar o que não for erro de domínio

**Tests**: unit
**Gate**: quick

**Commit**: `fix(bags): inserir produto sem sacola ativa deixa de falhar em silencio`

---

### T8: ✅ Listagem de produtos com busca e filtro de excluídos

**What**: Acrescentar o parâmetro `search` e o filtro de exclusão lógica à listagem de produtos.
**Where**: `src/use-cases/get-all-products-use-case.ts`
**Depends on**: T7
**Reuses**: `findAll` existente nas duas implementações
**Requirement**: STAB-23

**Done when**:

- [x] `IProductFindInput` passa a aceitar `search?: string`
- [x] Implementação Prisma usa `contains` com `mode: 'insensitive'` e ignora `deleted_at` preenchido
- [x] Implementação in-memory reproduz o mesmo comportamento
- [x] Spec `src/use-cases/test/get-all-products-use-case.spec.ts` criada cobrindo STAB-15, STAB-23 e STAB-24
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 24 tests pass (plano previa 20, antes do T15 e do teste extra do T6)
- [x] `softDelete` antecipado do T10 (merge backward: o teste de STAB-15 precisa de um produto excluído)
- [x] `findAll` in-memory passa a tratar `is_sold` indefinido como ausência de filtro, como o Prisma; antes devolvia lista vazia

**Tests**: unit
**Gate**: quick

**Commit**: `feat(products): busca por descricao e filtro de excluidos na listagem`

---

### T9: ✅ Use case de atualização de produto

**What**: Criar o use case que atualiza produto respeitando a trava de preço e custo após venda.
**Where**: `src/use-cases/update-product-use-case.ts`
**Depends on**: T8
**Reuses**: `ProductNotFoundError`; `ProductAlreadySoldError` criado em T5
**Requirement**: STAB-11

**Done when**:

- [x] Produto sem venda registrada tem `description`, `price`, `cost`, `stock` e `stock_type` persistidos
- [x] Alteração de `price` ou `cost` em produto já vendido lança `ProductAlreadySoldError` com a mensagem "Cannot change price or cost of a sold product."
- [x] Alteração apenas de `description` ou `stock` em produto já vendido é persistida
- [x] Produto inexistente ou com `deleted_at` preenchido lança `ProductNotFoundError`
- [x] Spec `src/use-cases/test/update-product-use-case.spec.ts` criada cobrindo STAB-11, STAB-12, STAB-13 e STAB-17
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 28 tests pass (plano previa 24, antes do T15 e do teste extra do T6)
- [x] `hasSalesForProduct` acrescentado ao repositório de vendas: `is_sold` não basta, porque produto `multiple` com estoque restante tem `is_sold` falso mesmo já tendo vendido
- [x] `ProductAlreadySoldError` passa a aceitar mensagem, porque STAB-04 e STAB-12 usam a mesma classe com textos distintos
- [x] O teste de STAB-17 passou a cobrir update e delete em T10

**Tests**: unit
**Gate**: quick

**Commit**: `feat(products): use case de atualizacao com trava de preco apos venda`

---

### T10: ✅ Use case de exclusão lógica de produto

**What**: Criar o use case que preenche `deleted_at` sem alterar o histórico de sacolas.
**Where**: `src/use-cases/delete-product-use-case.ts`
**Depends on**: T9
**Reuses**: `ProductNotFoundError`; `InMemoryBagRepository` para o total da sacola
**Requirement**: STAB-14

**Done when**:

- [x] `softDelete(id: string)` acrescentado à interface de produtos e às duas implementações (antecipado em T8)
- [x] Exclusão preenche `deleted_at` com a data corrente
- [x] Produto inexistente ou já excluído lança `ProductNotFoundError`
- [x] Spec `src/use-cases/test/delete-product-use-case.spec.ts` criada cobrindo STAB-14 e STAB-16, com o total da sacola verificado antes e depois
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 30 tests pass (plano previa 26, antes do T15 e do teste extra do T6)
- [x] `InMemoryBagRepository` passa a somar o total pelo preço do produto, espelhando a junção do `$queryRaw`; antes somava preços que ele mesmo guardava e o teste de STAB-16 passaria trivialmente

**Tests**: unit
**Gate**: quick

**Commit**: `feat(products): exclusao logica preservando o historico de sacolas`

---

### T11: ✅ Rotas de atualização e exclusão de produto

**What**: Expor `PUT /products/:id` e `DELETE /products/:id` com validação Zod e tradução dos erros de domínio.
**Where**: `src/http/controllers/products/routes.ts`
**Depends on**: T10
**Reuses**: Padrão de `src/http/controllers/clients/register-client-controller.ts`
**Requirement**: STAB-12

**Done when**:

- [x] Controllers criados em `src/http/controllers/products/` para atualizar e excluir
- [x] `ProductAlreadySoldError` traduz para 409, `ProductNotFoundError` para 404
- [x] Exclusão responde 204 sem corpo; atualização responde 200 com o produto
- [x] `stock` negativo é recusado pelo schema Zod com 400
- [x] Gate check passes: `npm run build && npx eslint src --ext .ts && npx tsc --noEmit && npx vitest run`
- [x] Test count: 30 tests pass (no silent deletions)

**Tests**: none
**Gate**: build

**Commit**: `feat(products): rotas de atualizacao e exclusao`

---

### T12: ✅ Use case de atualização de cliente

**What**: Criar o use case que atualiza os dados cadastrais do cliente.
**Where**: `src/use-cases/update-client-use-case.ts`
**Depends on**: T11
**Reuses**: `ClientNotFoundError`; `InMemoryClientRepository`
**Requirement**: STAB-18

**Done when**:

- [x] `update` e `softDelete` acrescentados à interface de clientes e às duas implementações
- [x] `name`, `instagram_name` e `email` são persistidos
- [x] Cliente inexistente ou com `deleted_at` preenchido lança `ClientNotFoundError`
- [x] Spec `src/use-cases/test/update-client-use-case.spec.ts` criada cobrindo STAB-18 e STAB-22
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 32 tests pass (plano previa 28, antes do T15 e do teste extra do T6)
- [x] O teste de STAB-22 passou a cobrir update e delete em T13

**Tests**: unit
**Gate**: quick

**Commit**: `feat(clients): use case de atualizacao de cliente`

---

### T13: ✅ Use case de exclusão lógica de cliente

**What**: Criar o use case que exclui logicamente o cliente, bloqueando quando há sacola ativa.
**Where**: `src/use-cases/delete-client-use-case.ts`
**Depends on**: T12
**Reuses**: `findActiveBagByClientId` existente; `ClientNotFoundError`
**Requirement**: STAB-19

**Done when**:

- [x] `ClientHasActiveBagError` criado em `src/use-cases/errors/client-has-active-bag-error.ts` com a mensagem "Cannot delete a client with an active bag."
- [x] Cliente sem sacola ativa tem `deleted_at` preenchido
- [x] Cliente com sacola ativa lança `ClientHasActiveBagError`
- [x] Listagem de clientes omite os excluídos
- [x] Spec `src/use-cases/test/delete-client-use-case.spec.ts` criada cobrindo STAB-19, STAB-20 e STAB-21
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 35 tests pass (plano previa 31, antes do T15 e do teste extra do T6)

**Tests**: unit
**Gate**: quick

**Commit**: `feat(clients): exclusao logica com bloqueio por sacola ativa`

---

### T14: ✅ Rotas de atualização e exclusão de cliente

**What**: Expor `PUT /clients/:id` e `DELETE /clients/:id` com validação Zod e tradução dos erros de domínio.
**Where**: `src/http/controllers/clients/routes.ts`
**Depends on**: T13
**Reuses**: Padrão de `src/http/controllers/clients/register-client-controller.ts`
**Requirement**: STAB-20

**Done when**:

- [x] Controllers criados em `src/http/controllers/clients/` para atualizar e excluir
- [x] `ClientHasActiveBagError` traduz para 409, `ClientNotFoundError` para 404
- [x] Exclusão responde 204 sem corpo; atualização responde 200 com o cliente
- [x] Gate check passes: `npm run build && npx eslint src --ext .ts && npx tsc --noEmit && npx vitest run`
- [x] Test count: 35 tests pass (no silent deletions)

**Tests**: none
**Gate**: build

**Commit**: `feat(clients): rotas de atualizacao e exclusao`

---

### T15: ✅ Inserção em sacola atômica e com produto inexistente recusado

**What**: Validar a lista inteira antes de gravar e persistir os produtos da sacola numa única chamada.
**Where**: `src/use-cases/insert-products-bag.ts`
**Depends on**: T7
**Reuses**: `findManyByIds` de T4; padrão de efeito calculado de T5 (AD-001)
**Requirement**: STAB-25

**Done when**:

- [x] `createMany(data: IBagProductCreateInput[]): Promise<void>` na interface e nas duas implementações
- [x] Produto inexistente na lista lança `ProductNotFoundError`, corrigindo `productInfo?.is_sold === false`, que deixava passar porque `undefined === false` é falso
- [x] A lista inteira é validada antes da primeira escrita
- [x] A persistência acontece em uma única chamada a `createMany`
- [x] `insertProductsInBag` traduz `ProductNotFoundError` para 404
- [x] Spec de inserção em sacola estendida cobrindo STAB-25, STAB-26 e STAB-27
- [x] Gate check passes: `npx tsc --noEmit && npx vitest run --reporter=verbose`
- [x] Test count: 21 tests pass (no silent deletions)

**Tests**: unit
**Gate**: quick

**Commit**: `fix(bags): inserir produtos em sacola valida antes de gravar`

---

### T16: ✅ Fechar os achados do Verifier

**What**: Corrigir os 11 achados do Verifier num passe, com os cinco que exigem regra nova acrescentados à spec como STAB-28 a STAB-32.
**Where**: `src/http/controllers/sales/insert-sales-controller.ts`
**Depends on**: T15
**Reuses**: Padrão de tradução de erro de domínio já aplicado em `insertProductsInBag`
**Requirement**: STAB-28

**Done when**:

- [x] `insertSalesController` deixa de responder 400 com a chave `erro` para tudo: 404 para produto inexistente, 409 para produto vendido e estoque insuficiente, 400 para lista vazia, e relança o resto
- [x] `product_list` recusa lista vazia no Zod e no use case, na venda e na inserção em sacola
- [x] `GetProductDetailsUseCase` lança `ProductNotFoundError` para inexistente ou excluído, e o controller responde 404 no lugar de 409
- [x] `UpdateProductUseCase` recusa `stock` negativo, mantendo o invariante de STAB-10 também fora do caminho da venda
- [x] Repor estoque de peça `multiple` esgotada limpa `is_sold`, devolvendo a peça ao catálogo
- [x] `getProducts` deixa de transformar qualquer falha em 409
- [x] O dublê da sacola perde o fallback `sale.price`, que fazia o teste de STAB-16 não poder falhar
- [x] Os testes de C2, C4, C9, C17, C20, C22 e C25 passam a asserir a mensagem que o critério fixa, não só a classe
- [x] Gate check passes: `npm run build && npx eslint src --ext .ts && npx tsc --noEmit && npx vitest run`
- [x] Test count: 41 tests pass (no silent deletions)
- [x] Segunda rodada do Verifier: invariante de STAB-10 ainda furada na criação de produto, fechada por STAB-33; `is_sold` passa a ir na mesma escrita do update, no lugar de um `clearSold` separado

**Tests**: unit
**Gate**: build

**Commit**: `fix(api): fecha os achados da verificacao`

---

## Checks

**Run unit**: `npx vitest run --reporter=verbose`

**Build**: `npm run build; npx eslint src --ext .ts`

**C1** - Uma rota cujo handler lança erro não previsto responde 500 (STAB-01, AC 1)
Proof: run unit | ✓ errorHandler > responds 500 when the route throws an unexpected error

**C2** - Inserir produtos sem sacola ativa lança o erro com a mensagem "Client does not have an active bag." (STAB-02, AC 1)
Proof: run unit | ✓ InsertProductsInBagUseCase > rejects when the client has no active bag

**C3** - Inserir produtos sem sacola ativa não cria nenhum registro em bag_products (STAB-03, AC 1)
Proof: run unit | ✓ InsertProductsInBagUseCase > creates no bag product when the client has no active bag

**C4** - Venda com produto já vendido é recusada com "Product already sold." (STAB-04, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > rejects the sale when a product is already sold

**C5** - Venda com produto já vendido não deixa nenhuma linha em sales (STAB-05, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > persists no sale row when a product is already sold

**C6** - A venda persiste todas as linhas em uma única chamada transacional (STAB-06, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > persists every row in a single transaction call

**C7** - Produto multiple tem estoque reduzido em uma unidade por item vendido (STAB-07, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > decreases stock by one unit for a multiple stock product

**C8** - Produto multiple com estoque zerado passa a is_sold verdadeiro (STAB-08, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > marks a multiple stock product as sold when stock reaches zero

**C9** - Venda de produto multiple sem saldo é recusada com "Insufficient stock." (STAB-09, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > rejects the sale when stock is insufficient

**C10** - Nenhum efeito de venda produz estoque negativo (STAB-10, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > never produces a negative stock

**C11** - Produto sem venda tem todos os campos atualizados (STAB-11, AC 1)
Proof: run unit | ✓ UpdateProductUseCase > updates every field of a product without sales

**C12** - Alterar preço de produto vendido é recusado com "Cannot change price or cost of a sold product." (STAB-12, AC 1)
Proof: run unit | ✓ UpdateProductUseCase > rejects a price change on a sold product

**C13** - Descrição de produto vendido continua editável (STAB-13, AC 1)
Proof: run unit | ✓ UpdateProductUseCase > updates the description of a sold product

**C14** - Excluir produto preenche deleted_at com a data corrente (STAB-14, AC 1)
Proof: run unit | ✓ DeleteProductUseCase > sets deleted_at when the product is deleted

**C15** - Produto excluído some da listagem (STAB-15, AC 1)
Proof: run unit | ✓ GetProductsUseCase > omits deleted products from the listing

**C16** - O total da sacola não muda após a exclusão lógica de um produto que ela contém (STAB-16, AC 1)
Proof: run unit | ✓ DeleteProductUseCase > keeps the bag total unchanged after the product is deleted

**C17** - Atualizar ou excluir produto inexistente é recusado com "Product not found" (STAB-17, AC 1)
Proof: run unit | ✓ UpdateProductUseCase > rejects update and delete of a missing product

**C18** - Cliente tem name, instagram_name e email atualizados (STAB-18, AC 1)
Proof: run unit | ✓ UpdateClientUseCase > updates name instagram_name and email

**C19** - Excluir cliente sem sacola ativa preenche deleted_at (STAB-19, AC 1)
Proof: run unit | ✓ DeleteClientUseCase > sets deleted_at when the client has no active bag

**C20** - Excluir cliente com sacola ativa é recusado com "Cannot delete a client with an active bag." (STAB-20, AC 1)
Proof: run unit | ✓ DeleteClientUseCase > rejects deleting a client with an active bag

**C21** - Cliente excluído some da listagem (STAB-21, AC 1)
Proof: run unit | ✓ DeleteClientUseCase > omits deleted clients from the listing

**C22** - Atualizar ou excluir cliente inexistente é recusado com "Client not found" (STAB-22, AC 1)
Proof: run unit | ✓ UpdateClientUseCase > rejects update and delete of a missing client

**C25** - Produto inexistente na lista recusa a inserção com "Product not found" (STAB-25, AC 1)
Proof: run unit | ✓ InsertProductsInBagUseCase > rejects when a product in the list does not exist

**C26** - Produto não vendido na lista não deixa nenhum registro em bag_products (STAB-26, AC 1)
Proof: run unit | ✓ InsertProductsInBagUseCase > creates no bag product when a product in the list is not sold

**C27** - A inserção em sacola persiste todos os produtos numa única chamada (STAB-27, AC 1)
Proof: run unit | ✓ InsertProductsInBagUseCase > persists every product in a single call

**C28** - Venda com lista de produtos vazia é recusada sem chamar a persistência (STAB-28, AC 1)
Proof: run unit | ✓ InsertSalesUseCase > rejects an empty product list

**C29** - Inserção em sacola com lista vazia é recusada sem chamar a persistência (STAB-29, AC 1)
Proof: run unit | ✓ InsertProductsInBagUseCase > rejects an empty product list

**C30** - Repor estoque de peça multiple esgotada limpa is_sold (STAB-30, AC 1)
Proof: run unit | ✓ UpdateProductUseCase > clears is_sold when a sold out multiple product is restocked

**C31** - Atualização com estoque negativo é recusada (STAB-31, AC 1)
Proof: run unit | ✓ UpdateProductUseCase > rejects a negative stock

**C32** - Produto inexistente ou excluído solicitado por id é recusado (STAB-32, AC 1)
Proof: run unit | ✓ GetProductDetailsUseCase > rejects a missing or deleted product

**C33** - Criação de produto com estoque negativo é recusada (STAB-33, AC 1)
Proof: run unit | ✓ CreateProductUseCase > rejects a negative stock on creation

**C23** - Busca por descrição ignora maiúsculas e minúsculas (STAB-23, AC 1)
Proof: run unit | ✓ GetProductsUseCase > filters products by description ignoring case

**C24** - Busca sem correspondência devolve lista vazia (STAB-24, AC 1)
Proof: run unit | ✓ GetProductsUseCase > returns an empty list when search matches nothing

---

## Handoff

The feature's live state, written as it happens - a compaction gives no warning.

**Settled mid-build:** 2026-11-28 - user: "faz a correção InsertProductsInBagUseCase: productInfo?.is_sold === false deixa passar produto inexistente" e "grava item a item: se o terceiro produto falhar, os dois primeiros já estão na sacola... merece o mesmo tratamento" - viraram STAB-25 a STAB-27 e a task T15, em uma Fase 5 acrescentada; executada logo após a Fase 2, antes da Fase 3, por depender apenas de T7. 2026-11-28 - migração antiga `20250408161229_add_email_column_to_clients_table` estava meio aplicada no banco local (coluna `email` já existia como NOT NULL, `instagram_name` seguia nullable): registrada com `migrate resolve --applied`, sem alterar constraints dos dados. Drift remanescente: `clients.instagram_name` nullable no banco e obrigatório no schema. 2026-11-28 - Postgres local: user: "Pinar a imagem em PG 16 (recomendado)" - imagem fixada no docker-compose.yml, sem perda dos dados; migração do T3 aplicada com `prisma migrate deploy` depois. 2026-11-28 - edição não commitada do docker-compose.yml: user: "É minha, deixa como está" - não commitar nem descartar. Em 2026-11-28, no fechamento, user: "Commita o pin num chore separado" - a edição foi versionada junto com o pin da imagem.
**Dispatched:** 2026-11-28 - Verifier (independent sub-agent) at HEAD be70f77, diff range 2d60191..be70f77 - returned: FAIL, 11 findings. Estendido em abbf8a0 para julgar C28-C32 (todos holds, mais um defeito novo no caminho de criação) - returned. Estendido em 20c35d5 para julgar C33 - returned: holds. Screens sub-agent não despachado: nenhum critério cita capture.
**Walked:** none - feature sem tela; as histórias são verificadas pelos testes de use case

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6

Phase 1:  T1 ------→ T2 ------→ T3
Phase 2:  T3 ------→ T4 ------→ T5 ------→ T6 ------→ T7
Phase 3:  T7 ------→ T8 ------→ T9 ------→ T10 -----→ T11
Phase 4:  T11 -----→ T12 -----→ T13 -----→ T14
Phase 5:  T7 ------→ T15
Phase 6:  T15 -----→ T16
```

Execution is strictly sequential - there is no intra-phase parallelism.
