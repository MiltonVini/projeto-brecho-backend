# Backend Stabilization Context

**Gathered:** 2026-11-28
**Spec:** `.specs/features/backend-stabilization/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Corrigir as falhas de confiabilidade das operações de escrita do backend e concluir as regras de negócio incompletas de produtos, clientes e estoque. Entrega restrita ao repositório `projeto-brecho`. Os itens de frontend seguem em feature separada, após a instalação de um runner de testes.

---

## Implementation Decisions

### Divisão da feature

- A feature cobre apenas o backend — user: "Backend agora, frontend depois".
- Motivo: a skill exige que cada critério de aceite tenha um teste do próprio projeto como prova, e o frontend não possui runner de testes. O backend já tem Vitest e repositórios in-memory.
- Os itens de frontend (rotas desprotegidas, tratamento de 401, `console.log` com senha em `Auth.tsx`, botão "Adicionar Venda" sem ação, link `to=""` na sidebar) ficam para a feature seguinte, que começa instalando Vitest + Testing Library.

### Exclusão de produtos e clientes

- Exclusão lógica via campo `deleted_at` — user: "Soft delete".
- Motivo: `total_amount` das sacolas é calculado por junção com `products`; exclusão física reescreveria o valor de vendas passadas e deixaria `sales` e `bag_products` órfãos.
- Registros com `deleted_at` preenchido somem das listagens, mas continuam resolvendo as junções do histórico.

### Edição de produto já vendido

- `price` e `cost` travam após a primeira venda; `description`, `stock` e `stock_type` seguem editáveis — user: "Bloquear preço/custo após venda".
- Motivo: a consulta de `total_amount` lê `products.price` no momento do cálculo, então alterar o preço reescreve retroativamente o total de sacolas já entregues.
- Congelar o preço praticado na tabela `sales` foi avaliado e descartado nesta feature: exige migração e reescrita da consulta de total. Fica registrado em Deferred Ideas como pré-requisito do módulo financeiro.

### Estoque e atomicidade da venda

- Estoque insuficiente bloqueia a transação inteira, sem gravação parcial — user: "Bloquear a venda inteira".
- Motivo: hoje `InsertSalesUseCase` grava linha a linha dentro de um laço; uma falha no meio deixa a venda parcialmente registrada.
- Decorrência técnica: a venda passa a validar toda a lista antes de gravar e a persistir dentro de uma transação única.

### Agent's Discretion

- Formato da busca de produtos: correspondência parcial na `description`, sem diferenciar maiúsculas de minúsculas, via parâmetro `search` na listagem já existente.
- Códigos e mensagens de erro seguem o padrão já adotado no projeto: classe de erro de domínio em `src/use-cases/errors/`, traduzida para HTTP no controller.

### Declined / Undiscussed Gray Areas → Assumptions

Nenhuma área foi declinada. As decisões de menor impacto estão registradas como assumptions na spec, para correção da usuária.

---

## Specific References

Auditoria do código realizada em 2026-11-28, que originou o backlog de pendências P0 a P3 e alimentou as seções 2.3 e 2.4 do documento do projeto de extensão.

---

## Deferred Ideas

- Congelar o preço praticado na tabela `sales` — pré-requisito do módulo financeiro.
- Multi-tenant (`user_id` em produtos, clientes, vendas e sacolas).
- Upload de fotografia dos produtos.
- Centralização de atendimento (Instagram/WhatsApp).
- Chave estrangeira de `sales` para `bags` e `clients`.
- Geração atômica de `sale_id`.
- Unificação das bibliotecas de JWT (`@fastify/jwt` e `jsonwebtoken`).
- `InsertProductsInBagUseCase`: `productInfo?.is_sold === false` deixa passar produto inexistente, porque `undefined === false` é falso. Encontrado em T7, fora do escopo dos critérios.
- `getProducts` lê `is_sold` de `request.params` numa rota sem parâmetros, então o filtro nunca chega ao repositório. Encontrado em T8; não corrigido porque fazê-lo mudaria o comportamento da listagem sem critério que o cubra.
- Vários controllers respondem 409 por `catch` genérico (`getProducts`, `getProductDetais`, `createProduct`). Com o error handler do T2 no lugar, o correto é tratar o erro de domínio e relançar o resto, como foi feito em `insertProductsInBag`.
- `InsertProductsInBagUseCase` grava item a item: se o terceiro produto falhar, os dois primeiros já estão na sacola. Mesma classe de problema que a venda tinha antes do T5, e merece o mesmo tratamento transacional.
