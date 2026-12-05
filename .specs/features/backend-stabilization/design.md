# Backend Stabilization Design

**Spec**: `.specs/features/backend-stabilization/spec.md`
**Status**: Draft

---

## Architecture Overview

A feature não introduz camada nova. Mantém o fluxo Controller → Use Case → Repository já estabelecido e muda três coisas: o use case de venda passa a validar tudo antes de gravar e a persistir por um único método transacional (AD-001); produtos e clientes ganham exclusão lógica (AD-002); e o error handler global passa a responder quando o erro não é de validação.

```mermaid
sequenceDiagram
    participant C as insertSalesController
    participant U as InsertSalesUseCase
    participant P as IProductRepository
    participant S as ISalesRepository
    participant DB as PostgreSQL

    C->>U: execute({ product_list, client_id, bag_id })
    U->>P: findManyByIds(product_list)
    P-->>U: produtos
    Note over U: valida existência, is_sold e stock<br/>lança 409 antes de qualquer escrita
    Note over U: calcula effect:<br/>rows[] + updates[]
    U->>S: insertTransaction(effect)
    S->>DB: prisma.$transaction([...])
    DB-->>S: ok
    S-->>U: void
    U-->>C: void
    C-->>C: 201
```

A validação acontece inteira antes da primeira escrita. Isso é o que satisfaz STAB-05 e STAB-06: não existe estado intermediário em que parte da venda foi gravada.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| Classes de erro de domínio | `src/use-cases/errors/` | Estender com as novas; o padrão `instanceof` no controller já existe |
| `ClientNotFoundError`, `ProductNotFoundError` | `src/use-cases/errors/` | Reutilizar nos novos use cases de update e delete |
| Padrão controller + Zod | `src/http/controllers/clients/register-client-controller.ts` | Copiar a forma para os novos controllers |
| Repositórios in-memory | `src/repositories/in-memory/` | Estender; criar os que faltam para as novas specs |
| `prisma.$transaction` | `@prisma/client` | Primeira utilização no projeto; base do AD-001 |
| Registro de rotas por recurso | `src/http/controllers/*/routes.ts` | Acrescentar as novas rotas nos arquivos existentes |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| PostgreSQL | Migração Prisma acrescentando `deleted_at` em `products` e `clients` |
| Frontend | Nenhuma rota existente muda de contrato; as novas são aditivas (`PUT`/`DELETE` e o parâmetro `search`) |

---

## Components

### InsertSalesUseCase (reescrita)

- **Purpose**: Validar a venda inteira e persistir seu efeito de forma atômica.
- **Location**: `src/use-cases/insert-sales-use-case.ts`
- **Interfaces**:
  - `execute(data: SalesUseCaseRequest): Promise<void>` - lança `ProductNotFoundError`, `ProductAlreadySoldError` ou `InsufficientStockError` antes de qualquer escrita
- **Dependencies**: `ISalesRepository`, `IProductRepository`
- **Reuses**: `getLastSaleId()` existente; estrutura de erros de domínio

### ISalesRepository.insertTransaction (novo método)

- **Purpose**: Gravar as linhas de venda e as atualizações de produto numa transação única.
- **Location**: `src/repositories/i-sales-repository.ts`, `prisma/sales-repository.ts`, `in-memory/in-memory-sales-repository.ts`
- **Interfaces**:
  - `insertTransaction(effect: ISaleEffect): Promise<void>`
- **Dependencies**: `prisma.$transaction` na implementação real
- **Reuses**: nada; é o método novo que materializa o AD-001

### InMemorySalesRepository (novo)

- **Purpose**: Permitir testar a venda sem banco.
- **Location**: `src/repositories/in-memory/in-memory-sales-repository.ts`
- **Interfaces**: implementa `ISalesRepository` inteira
- **Dependencies**: nenhuma
- **Reuses**: forma dos in-memory existentes

### InMemoryBagProductsRepository (novo)

- **Purpose**: Permitir testar a inserção de produtos em sacola (STAB-02, STAB-03).
- **Location**: `src/repositories/in-memory/in-memory-bag-products-repository.ts`
- **Interfaces**: implementa `IBagProductsRepository`
- **Dependencies**: nenhuma

### UpdateProductUseCase / DeleteProductUseCase (novos)

- **Purpose**: Corrigir e remover produto respeitando AD-002 e AD-003.
- **Location**: `src/use-cases/update-product-use-case.ts`, `src/use-cases/delete-product-use-case.ts`
- **Interfaces**:
  - `execute(data: UpdateProductRequest): Promise<Product>`
  - `execute(id: string): Promise<void>`
- **Dependencies**: `IProductRepository`, `ISalesRepository` (para saber se houve venda)
- **Reuses**: `ProductNotFoundError`

### UpdateClientUseCase / DeleteClientUseCase (novos)

- **Purpose**: Corrigir e remover cliente, bloqueando quando há sacola ativa.
- **Location**: `src/use-cases/update-client-use-case.ts`, `src/use-cases/delete-client-use-case.ts`
- **Dependencies**: `IClientRepository`, `IBagRepository`
- **Reuses**: `ClientNotFoundError`, `findActiveBagByClientId` existente

### Error handler global (correção)

- **Purpose**: Responder HTTP 500 quando o erro não é `ZodError` (STAB-01).
- **Location**: `src/app.ts`
- **Reuses**: o handler atual, que hoje apenas registra em log e não envia resposta

---

## Data Models

```prisma
model Product {
  // campos atuais mantidos
  deleted_at DateTime?
}

model Clients {
  // campos atuais mantidos
  deleted_at DateTime?
}
```

```typescript
interface ISaleEffect {
  rows: { sale_id: bigint; product_id: string; client_id?: string | null; bag_id?: string | null }[]
  updates: { id: string; stock: number | null; is_sold: boolean }[]
}
```

**Relationships**: nenhum relacionamento novo. `deleted_at` nulo significa ativo.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Erro não previsto em qualquer rota | Error handler global responde 500 | A interface deixa de exibir sucesso falso |
| Cliente sem sacola ativa ao inserir produtos | `ClientHasNoActiveBagError` → 409 | Mensagem explícita no lugar do silêncio atual |
| Produto já vendido na lista da venda | `ProductAlreadySoldError` → 409 | Venda inteira recusada, nada gravado |
| Estoque insuficiente | `InsufficientStockError` → 409 | Venda inteira recusada |
| Alterar preço de produto vendido | `ProductAlreadySoldError` → 409 | Edição recusada com motivo |
| Excluir cliente com sacola ativa | `ClientHasActiveBagError` → 409 | Exclusão recusada com motivo |
| Produto ou cliente inexistente ou excluído | `ProductNotFoundError` / `ClientNotFoundError` → 404 | Mensagem padrão |

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| ------- | -------- | ------ | ---------- |
| Error handler global não envia resposta em erro não-Zod | `src/app.ts:44` | O handler só faz `console.error`; a requisição fica sem resposta. É a causa raiz de STAB-01, maior que o `return` fora do `try/catch` | Primeira task da fase 1 corrige o handler; o conserto do controller vira complemento |
| `tsc --noEmit` vermelho: 10 erros em um arquivo | `src/repositories/in-memory/in-memory-products-repository.ts:13-29` | `update()` usa `find()` onde deveria `findIndex()` e compara objeto com `>= 0`; nunca funcionou. O build com `tsup` não checa tipos, por isso a CI está verde | Task 1 corrige o arquivo; o gate de toda task passa a incluir `npx tsc --noEmit` |
| `ProductUpdateInput` declarado no arquivo de usuários | `src/repositories/i-users-repository.ts` | Tipo de produto morando na interface errada, usado por dois arquivos | Task 1 move para `i-products-repository.ts` |
| `getLastSaleId() + 1` não é atômico | `src/use-cases/insert-sales-use-case.ts:21` | Duas vendas simultâneas geram o mesmo `sale_id` | Fora de escopo declarado; o `$transaction` reduz a janela, não a elimina. Registrado em Deferred Ideas |
| `sales` sem chave estrangeira para `bags` e `clients` | `prisma/schema.prisma` | Permite registro órfão; é o que torna a exclusão lógica obrigatória | Mitigado por AD-002; correção estrutural fora de escopo |
| Nenhum teste cobre controllers | `src/use-cases/test/` | Os critérios citam status HTTP, mas só o use case é testável hoje | Critérios são provados na fronteira do use case, pelo erro de domínio que determina o status; o mapeamento erro→status é verificado por leitura na fase de verificação |
| `tsup` compila os `.spec` para `build/` | `package.json` | Testes vão para o artefato de produção | Fora de escopo; anotado |

---

## Tech Decisions

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Comando de build do gate | `npm run build` | `npx tsc --noEmit` está vermelho no baseline e bloquearia o início pelo gate `--execute`; a checagem de tipos entra como gate por task a partir da task 1 |
| Leitura de produtos na venda | `findManyByIds` novo, uma consulta | O laço atual faz duas consultas por item; validar antes exige ler tudo uma vez |
| Filtro de exclusão lógica | Aplicado no repositório, não no use case | Mantém a regra de visibilidade junto da consulta e evita que cada use case lembre do filtro |
| Status de exclusão | 204 sem corpo | Coerente com as criações, que respondem 201 sem corpo |

> AD-001, AD-002 e AD-003 foram registrados em `.specs/STATE.md` por governarem features futuras.
