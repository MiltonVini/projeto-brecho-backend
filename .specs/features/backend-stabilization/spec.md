# Backend Stabilization Specification

**Approved**: 2026-11-28 - user: "aprovado, pode seguir"

## Problem Statement

A aplicação está em uso real no Unusual Brechó, mas o backend confirma operações que não foram persistidas: a criação de sacola responde sucesso mesmo diante de erro não previsto, a inserção de produtos em sacola é ignorada em silêncio quando não há sacola ativa, e uma venda pode gravar parte dos itens antes de falhar. Para a empreendedora isso significa acreditar ter registrado uma venda que não existe no banco. Além disso, regras prometidas estão incompletas: não há baixa de estoque para produtos de múltiplas unidades e não é possível corrigir nem remover um produto ou cliente cadastrado errado.

## Goals

- [ ] Nenhuma operação de escrita responde sucesso sem ter persistido o efeito que anuncia
- [ ] Venda é atômica: grava todos os itens da transação ou nenhum
- [ ] Produtos de `stock_type` "multiple" têm baixa automática de estoque e bloqueiam venda sem saldo
- [ ] Produtos e clientes podem ser corrigidos e removidos sem alterar o histórico de vendas e sacolas

## Out of Scope

Explicitamente excluído. Documentado para evitar ampliação de escopo.

| Feature | Reason |
| ------- | ------ |
| Correções no frontend | Repositório separado e sem runner de testes; vira a feature seguinte, que começa instalando Vitest + Testing Library |
| Módulo financeiro | Objetivo independente, depende de congelar o preço praticado na venda |
| Multi-tenant (`user_id`) | Exige migração de schema, reescrita das consultas e camada de autorização; não cabe no cronograma até 30/12/2026 |
| Upload de fotografia dos produtos | Depende de serviço de armazenamento ainda não contratado |
| Centralização de atendimento (Instagram/WhatsApp) | Integração externa, escopo próprio |
| Chave estrangeira de `sales` e `sale_id` atômico | Correção estrutural de modelagem, tratada junto do módulo financeiro |

---

## Assumptions & Open Questions

Toda ambiguidade está resolvida ou registrada aqui.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Escopo limitado ao backend | Feature 1 só em `projeto-brecho`; frontend vira feature 2 | Os gates da skill exigem teste do próprio projeto por critério, e o frontend não tem runner | y |
| Exclusão de produtos e clientes | Exclusão lógica por `deleted_at` | `total_amount` das sacolas lê `products.price` por junção; exclusão física reescreveria vendas passadas | y |
| Edição de produto já vendido | `price` e `cost` travados após a primeira venda | Alterar preço reescreve retroativamente o total de sacolas entregues | y |
| Estoque insuficiente na venda | Bloqueia a transação inteira, sem gravação parcial | Evita a gravação parcial que o laço atual produz | y |
| Atomicidade da venda | Validar toda a lista antes de gravar e persistir em transação única | Decorrência direta da decisão acima | y |
| Busca de produtos | Parâmetro `search` na listagem, correspondência parcial em `description`, sem diferenciar maiúsculas | Único campo textual do produto; mantém a rota existente | n |
| Resposta de exclusão | HTTP 204 sem corpo | Coerente com o padrão REST já usado nas criações (201 sem corpo) | n |
| Produtos excluídos em sacolas antigas | Continuam compondo `total_amount` | Exclusão lógica não altera histórico, por definição da decisão acima | n |
| Repor estoque de peça `single` esgotada | Não devolve a peça ao catálogo: STAB-30 nomeia só `multiple` | Peça única é única; `CreateProductUseCase` força `stock = 1` para `single`, então o caso é quase inalcançável. Apontado pelo Verifier como nota, não como achado | n |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Escrita confiável ⭐ MVP

**User Story**: Como dona do brechó, quero que o sistema só confirme uma operação quando ela realmente foi gravada, para não perder uma venda achando que a registrei.

**Why P1**: É a falha de maior impacto no uso real e a que a usuária não tem como perceber sozinha.

**Acceptance Criteria**:

1. **STAB-01** — IF o caso de uso de criação de sacola lança um erro não previsto THEN o sistema SHALL responder HTTP 500.
2. **STAB-02** — IF o cliente informado não possui sacola ativa ao inserir produtos THEN o sistema SHALL responder HTTP 409 com a mensagem "Client does not have an active bag."
3. **STAB-03** — IF o cliente informado não possui sacola ativa ao inserir produtos THEN o sistema SHALL manter a tabela `bag_products` sem nenhum registro novo.
4. **STAB-04** — IF algum produto da lista de uma venda já está marcado como vendido THEN o sistema SHALL responder HTTP 409 com a mensagem "Product already sold."
5. **STAB-05** — IF algum produto da lista de uma venda já está marcado como vendido THEN o sistema SHALL manter a tabela `sales` sem nenhum registro novo.
6. **STAB-06** — The system SHALL persistir todas as linhas de uma mesma transação de venda ou nenhuma.

**Independent Test**: Chamar cada operação em condição de falha e verificar, pelo repositório, que nada foi gravado e que o status devolvido não é de sucesso.

---

### P1: Baixa de estoque para produtos de múltiplas unidades ⭐ MVP

**User Story**: Como dona do brechó, quero que o estoque das peças de confecção própria diminua sozinho a cada venda, para não vender o que já acabou.

**Why P1**: Objetivo específico declarado no projeto e hoje registrado como `TODO` no código; sem ele o estoque informado nunca muda.

**Acceptance Criteria**:

1. **STAB-07** — WHEN uma venda inclui um produto com `stock_type` "multiple" THEN o sistema SHALL reduzir o `stock` desse produto em uma unidade por item vendido.
2. **STAB-08** — WHEN o `stock` de um produto "multiple" atinge 0 após uma venda THEN o sistema SHALL marcar `is_sold` como `true`.
3. **STAB-09** — IF uma venda solicita um produto "multiple" com `stock` igual a 0 THEN o sistema SHALL responder HTTP 409 com a mensagem "Insufficient stock."
4. **STAB-10** — The system SHALL manter `stock` maior ou igual a 0 em todo produto persistido.

**Independent Test**: Cadastrar produto "multiple" com estoque 2, vender duas unidades e verificar estoque 0 e `is_sold` verdadeiro; tentar a terceira venda e verificar o bloqueio.

---

### P2: Correção e remoção de produtos

**User Story**: Como dona do brechó, quero corrigir ou remover um produto cadastrado errado, sem alterar o valor de vendas que já aconteceram.

**Why P2**: Importante para a rotina, mas não impede o uso diário como as falhas de escrita.

**Acceptance Criteria**:

1. **STAB-11** — WHEN a usuária atualiza um produto que ainda não possui venda registrada THEN o sistema SHALL persistir `description`, `price`, `cost`, `stock` e `stock_type` e responder HTTP 200.
2. **STAB-12** — IF a usuária altera `price` ou `cost` de um produto que já possui venda registrada THEN o sistema SHALL responder HTTP 409 com a mensagem "Cannot change price or cost of a sold product."
3. **STAB-13** — WHEN a usuária atualiza apenas `description` ou `stock` de um produto já vendido THEN o sistema SHALL persistir a alteração e responder HTTP 200.
4. **STAB-14** — WHEN a usuária exclui um produto THEN o sistema SHALL preencher `deleted_at` com a data corrente e responder HTTP 204.
5. **STAB-15** — WHILE um produto possui `deleted_at` preenchido o sistema SHALL omiti-lo da listagem de produtos.
6. **STAB-16** — The system SHALL manter inalterado o `total_amount` de uma sacola após a exclusão lógica de um produto que ela contém.
7. **STAB-17** — IF a usuária atualiza ou exclui um produto inexistente ou já excluído THEN o sistema SHALL responder HTTP 404 com a mensagem "Product not found".

**Independent Test**: Criar produto, vender, tentar alterar preço (bloqueado), alterar descrição (aceito), excluir e conferir que sumiu da listagem mas o total da sacola não mudou.

---

### P2: Correção e remoção de clientes

**User Story**: Como dona do brechó, quero corrigir o cadastro de uma cliente e remover um cadastro duplicado, sem perder o histórico de sacolas dela.

**Why P2**: Mesma natureza da história anterior; cadastros duplicados por erro de digitação do @ do Instagram são frequentes.

**Acceptance Criteria**:

1. **STAB-18** — WHEN a usuária atualiza um cliente THEN o sistema SHALL persistir `name`, `instagram_name` e `email` e responder HTTP 200.
2. **STAB-19** — WHEN a usuária exclui um cliente sem sacola ativa THEN o sistema SHALL preencher `deleted_at` com a data corrente e responder HTTP 204.
3. **STAB-20** — IF a usuária exclui um cliente que possui sacola ativa THEN o sistema SHALL responder HTTP 409 com a mensagem "Cannot delete a client with an active bag."
4. **STAB-21** — WHILE um cliente possui `deleted_at` preenchido o sistema SHALL omiti-lo da listagem de clientes.
5. **STAB-22** — IF a usuária atualiza ou exclui um cliente inexistente ou já excluído THEN o sistema SHALL responder HTTP 404 com a mensagem "Client not found".

**Independent Test**: Criar cliente, abrir sacola, tentar excluir (bloqueado), entregar a sacola, excluir e conferir que sumiu da listagem com o histórico preservado.

---

### P1: Integridade da inserção em sacola ⭐ MVP

**User Story**: Como dona do brechó, quero que montar uma sacola grave todas as peças ou nenhuma, para não ficar com sacola pela metade quando algo dá errado.

**Why P1**: Mesma classe de falha que a venda tinha antes de STAB-06, encontrada durante a execução e acrescentada a pedido do usuário em 2026-11-28.

**Acceptance Criteria**:

1. **STAB-25** — IF algum produto da lista de inserção em sacola não existe THEN o sistema SHALL responder HTTP 404 com a mensagem "Product not found".
2. **STAB-26** — IF algum produto da lista de inserção em sacola não está vendido THEN o sistema SHALL manter a tabela `bag_products` sem nenhum registro novo.
3. **STAB-27** — The system SHALL persistir todos os produtos de uma inserção em sacola ou nenhum.

**Independent Test**: Montar uma sacola com três peças em que a terceira não foi vendida e verificar que nenhuma das três entrou.

---

### P1: Lacunas apontadas pela verificação ⭐ MVP

**User Story**: Como dona do brechó, quero que o sistema recuse operação vazia, devolva o status certo e me deixe repor estoque de uma peça esgotada.

**Why P1**: Lacunas encontradas pelo Verifier independente em 2026-11-28, sobre regras que os critérios aprovados deixaram sem cobertura.

**Acceptance Criteria**:

1. **STAB-28** — IF a lista de produtos de uma venda está vazia THEN o sistema SHALL recusar a venda sem chamar a persistência.
2. **STAB-29** — IF a lista de produtos de uma inserção em sacola está vazia THEN o sistema SHALL recusar a inserção sem chamar a persistência.
3. **STAB-30** — WHEN a atualização define `stock` maior que 0 em um produto `multiple` marcado como vendido THEN o sistema SHALL marcar `is_sold` como falso.
4. **STAB-31** — IF a atualização de produto recebe `stock` negativo THEN o sistema SHALL recusar a atualização.
5. **STAB-32** — IF um produto solicitado por id não existe ou possui `deleted_at` preenchido THEN o sistema SHALL lançar `ProductNotFoundError`.
6. **STAB-33** — IF a criação de produto recebe `stock` negativo THEN o sistema SHALL recusar a criação.

**Independent Test**: Tentar uma venda vazia, repor estoque de uma peça esgotada e vendê-la de novo, e buscar por id uma peça excluída.

---

### P3: Busca de produtos por descrição

**User Story**: Como dona do brechó, quero procurar uma peça pela descrição, para achá-la rápido ao montar uma sacola.

**Why P3**: Ganho de rotina; a listagem atual já funciona sem ele.

**Acceptance Criteria**:

1. **STAB-23** — WHEN a listagem de produtos recebe o parâmetro `search` THEN o sistema SHALL retornar apenas os produtos cuja `description` contenha o termo, sem diferenciar maiúsculas de minúsculas.
2. **STAB-24** — WHEN a listagem recebe um `search` sem correspondência THEN o sistema SHALL responder HTTP 200 com lista vazia.

**Independent Test**: Cadastrar três produtos com descrições distintas e conferir o retorno para um termo presente e um ausente.

---

## Edge Cases

- IF a lista de produtos de uma venda vem vazia THEN o sistema SHALL responder HTTP 400 com a mensagem "Validation error."
- IF a mesma peça única aparece duas vezes na lista de uma venda THEN o sistema SHALL responder HTTP 409 com a mensagem "Product already sold."
- WHEN um produto excluído logicamente é solicitado por id THEN o sistema SHALL responder HTTP 404 com a mensagem "Product not found".
- IF a atualização de produto envia `stock` negativo THEN o sistema SHALL responder HTTP 400 com a mensagem "Validation error."
- IF a lista de inserção em sacola contém um produto inexistente THEN o sistema SHALL recusar a inserção inteira

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| STAB-01 | P1: Escrita confiável | Implementing | Implemented (T2) |
| STAB-02 | P1: Escrita confiável | Implementing | Implemented (T7) |
| STAB-03 | P1: Escrita confiável | Implementing | Implemented (T7) |
| STAB-04 | P1: Escrita confiável | Implementing | Implemented (T5) |
| STAB-05 | P1: Escrita confiável | Implementing | Implemented (T5) |
| STAB-06 | P1: Escrita confiável | Implementing | Implemented (T5) |
| STAB-07 | P1: Baixa de estoque | Implementing | Implemented (T6) |
| STAB-08 | P1: Baixa de estoque | Implementing | Implemented (T6) |
| STAB-09 | P1: Baixa de estoque | Implementing | Implemented (T6) |
| STAB-10 | P1: Baixa de estoque | Implementing | Implemented (T6) |
| STAB-11 | P2: Correção e remoção de produtos | Implementing | Implemented (T9) |
| STAB-12 | P2: Correção e remoção de produtos | Implementing | Implemented (T9) |
| STAB-13 | P2: Correção e remoção de produtos | Implementing | Implemented (T9) |
| STAB-14 | P2: Correção e remoção de produtos | Implementing | Implemented (T10) |
| STAB-15 | P2: Correção e remoção de produtos | Implementing | Implemented (T8) |
| STAB-16 | P2: Correção e remoção de produtos | Implementing | Implemented (T10) |
| STAB-17 | P2: Correção e remoção de produtos | Implementing | Implemented (T10) |
| STAB-18 | P2: Correção e remoção de clientes | Implementing | Implemented (T12) |
| STAB-19 | P2: Correção e remoção de clientes | Implementing | Implemented (T13) |
| STAB-20 | P2: Correção e remoção de clientes | Implementing | Implemented (T13) |
| STAB-21 | P2: Correção e remoção de clientes | Implementing | Implemented (T13) |
| STAB-22 | P2: Correção e remoção de clientes | Implementing | Implemented (T13) |
| STAB-23 | P3: Busca de produtos | Implementing | Implemented (T8) |
| STAB-24 | P3: Busca de produtos | Implementing | Implemented (T8) |
| STAB-25 | P1: Integridade da inserção em sacola | Implementing | Implemented (T15) |
| STAB-26 | P1: Integridade da inserção em sacola | Implementing | Implemented (T15) |
| STAB-27 | P1: Integridade da inserção em sacola | Implementing | Implemented (T15) |

**ID format:** `STAB-[NUMBER]`

**Coverage:** 33 total, 0 mapeados para tasks, 24 não mapeados (a fase Tasks resolve).

---

## Sources

- Auditoria do código de `projeto-brecho` e `projeto-brecho-frontend` realizada em 2026-11-28 - origem do backlog P0 a P3 e das pendências desta feature.
- `src/use-cases/insert-sales-use-case.ts` - `TODO` de dedução de estoque múltiplo e de validação de produto já vendido.
- `src/repositories/prisma/products-repository.ts` - `update()` não implementado.
- Documento do projeto de extensão, seção 1.2 - objetivos específicos de organização de produtos e controle de estoque.

---

## Success Criteria

- [ ] Nenhuma rota de escrita devolve status de sucesso em cenário de falha, comprovado por teste
- [ ] Venda com qualquer item inválido não deixa nenhuma linha em `sales`
- [ ] Estoque de produto "multiple" chega a 0 e passa a bloquear novas vendas
- [ ] Produto e cliente excluídos somem das listagens e o `total_amount` das sacolas permanece o mesmo
- [ ] Suíte do projeto verde com os novos casos de uso cobertos
