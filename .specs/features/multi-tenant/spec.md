# Multi-Tenant Specification

**Approved**: 2026-12-05 - user: "Pode seguir com design"

## Problem Statement

Hoje o backend tem um único espaço de dados: todo usuário autenticado lê e altera todos os clientes, produtos, sacolas e vendas do banco. O cadastro (`POST /users`) é público, então qualquer pessoa que crie uma conta enxerga e pode alterar os dados do Unusual Shop. Para oferecer o sistema a outros brechós, cada conta precisa ser uma loja isolada.

## Goals

- [ ] Cada usuário (loja) lê e altera apenas os clientes, produtos, sacolas e vendas que ele mesmo criou
- [ ] Nenhuma rota protegida revela a existência de um recurso de outra loja
- [ ] O contrato com o frontend não muda: o tenant vem do token, não do payload

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Entidade `Store` com vários usuários por loja, papéis e convites | Decisão: cada `User` é uma loja (1 login = 1 loja) |
| Restringir o cadastro (convite, admin) | Decisão: cadastro continua aberto; cada conta nova nasce com loja vazia |
| Migração de dados existentes | Banco de produção está limpo; a coluna `user_id` nasce obrigatória |
| Alterações no frontend | O tenant é lido do `sub` do JWT; payloads e rotas não mudam |
| Row-Level Security no PostgreSQL | O isolamento é aplicado na camada de repositório, onde os testes in-memory alcançam |
| Exclusão de conta de usuário | Não existe hoje e não é exigida pelo isolamento |
| Unificação das bibliotecas de JWT (`@fastify/jwt` e `jsonwebtoken`) | Dívida já registrada na feature anterior; não é necessária para ler o `sub` |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Quem é o tenant | Cada `User` é uma loja; `user_id` em `clients`, `products`, `bags` e `sales` | Usa o `sub` que o JWT já carrega; sem tabela nova | y |
| Dados existentes | Sem migração de dados; `user_id` nasce `NOT NULL` | Banco de produção está limpo | y |
| Acesso a recurso de outra loja | HTTP 404 com a mesma mensagem de "não encontrado" | Não revela que o ID existe em outra loja | y |
| Cadastro de usuário | `POST /users` continua público | Cada conta nova é uma loja vazia e isolada | y |
| Numeração de `sale_id` | Sequência por loja, começando em 1 | Uma loja não enxerga o volume de vendas da outra | y |
| Unicidade do e-mail de cliente | Por loja | A mesma pessoa pode ser cliente de dois brechós | y |
| Origem do tenant | `sub` do JWT, validado no `ensureAuthenticated` e exposto ao controller | Nunca aceitar `user_id` vindo do corpo, query ou params | n |
| Token sem `sub` | HTTP 401 `{ message: 'Invalid token' }` | Mesmo comportamento de token inválido; todos os tokens emitidos hoje já têm `sub` | n |
| Sacola inexistente ou de outra loja em `GET`/`PATCH /bags/:bag_id` e `GET /sales/:bag_id` | HTTP 404 `{ message: 'Bag not found' }` | Hoje essas rotas respondem 409/400 por `catch` genérico; o 404 é exigido pelo isolamento. O frontend só trata o caminho de sucesso nessas rotas | n |
| Campo `user_id` nas respostas | Aceito como campo novo; TEN-26 proíbe só remover ou renomear campos | Aditivo, não quebra o frontend e é o ID de quem está logado — user: "Pode seguir coma opção A" | y |
| Isolamento por FK | `user_id` com FK para `users` em cada tabela, mais índice em `user_id` | Toda consulta passa a filtrar por `user_id` | n |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Dados isolados por loja ⭐ MVP

**User Story**: Como dona de um brechó, quero ver e alterar apenas os meus clientes, produtos, sacolas e vendas, para que outra loja cadastrada no sistema não acesse o meu negócio.

**Why P1**: É o objetivo da feature; sem ele, o cadastro aberto expõe os dados do Unusual Shop a qualquer conta nova.

**Acceptance Criteria**:

1. **TEN-01** — WHEN um usuário autenticado cria um cliente, produto, sacola ou venda THEN o sistema SHALL gravar o registro com `user_id` igual ao `sub` do token.
2. **TEN-02** — The system SHALL ignorar qualquer `user_id` enviado no corpo, na query ou nos parâmetros de uma requisição.
3. **TEN-03** — WHEN um usuário lista clientes (`GET /clients`) THEN o sistema SHALL devolver apenas clientes com `user_id` igual ao do token.
4. **TEN-04** — WHEN um usuário lista produtos (`GET /products`) THEN o sistema SHALL devolver apenas produtos com `user_id` igual ao do token.
5. **TEN-05** — WHEN um usuário lista sacolas (`GET /bags`) THEN o sistema SHALL devolver apenas sacolas com `user_id` igual ao do token.
6. **TEN-06** — IF um usuário consulta, atualiza ou exclui um cliente de outra loja por `/clients/:id` THEN o sistema SHALL responder HTTP 404 com a mensagem "Client not found".
7. **TEN-07** — IF um usuário consulta, atualiza ou exclui um produto de outra loja por `/products/:id` THEN o sistema SHALL responder HTTP 404 com a mensagem "Product not found".
8. **TEN-08** — IF um usuário consulta (`GET /bags/:bag_id`) ou entrega (`PATCH /bags/:bag_id`) uma sacola de outra loja THEN o sistema SHALL responder HTTP 404 com a mensagem "Bag not found".
9. **TEN-09** — IF um usuário consulta as vendas de uma sacola de outra loja (`GET /sales/:bag_id`) THEN o sistema SHALL responder HTTP 404 com a mensagem "Bag not found".
10. **TEN-10** — IF um usuário consulta a sacola ativa de um cliente de outra loja (`GET /clients/:client_id/active-bag`) THEN o sistema SHALL responder HTTP 404 com a mensagem "Client not found".
11. **TEN-11** — IF uma requisição de entrega de sacola é recusada por pertencer a outra loja THEN o sistema SHALL manter `is_delivered` e `delivered_at` da sacola inalterados.

**Independent Test**: Criar dois usuários A e B; A cadastra cliente, produto e sacola; B lista e recebe listas vazias, e B consulta/atualiza/exclui os IDs de A e recebe 404 sem alterar nada.

---

### P1: Operações compostas não cruzam lojas ⭐ MVP

**User Story**: Como dona de um brechó, quero que sacolas e vendas só aceitem clientes e produtos da minha loja, para que um ID de outra loja nunca entre no meu histórico nem altere o estoque de outro brechó.

**Why P1**: Sem isso, uma venda com ID de produto de outra loja baixa o estoque dela — o isolamento das leituras não basta.

**Acceptance Criteria**:

1. **TEN-12** — IF um usuário cria sacola (`POST /bags`) para um `client_id` de outra loja THEN o sistema SHALL responder HTTP 404 com a mensagem "Client not found".
2. **TEN-13** — IF um usuário cria sacola para um `client_id` de outra loja THEN o sistema SHALL manter a tabela `bags` sem nenhum registro novo.
3. **TEN-14** — IF a lista de uma venda (`POST /sales`) contém um produto de outra loja THEN o sistema SHALL responder HTTP 404 com a mensagem "Product not found".
4. **TEN-15** — IF a lista de uma venda contém um produto de outra loja THEN o sistema SHALL manter a tabela `sales`, o `stock` e o `is_sold` de todos os produtos inalterados.
5. **TEN-16** — IF uma venda informa `client_id` ou `bag_id` de outra loja THEN o sistema SHALL responder HTTP 404 com a mensagem "Client not found" ou "Bag not found", respectivamente, sem gravar nada.
6. **TEN-17** — IF a lista de inserção em sacola (`POST /bags/products`) contém um produto de outra loja THEN o sistema SHALL responder HTTP 404 com a mensagem "Product not found".
7. **TEN-18** — IF a inserção em sacola informa um `client_id` de outra loja THEN o sistema SHALL responder HTTP 404 com a mensagem "Client not found".
8. **TEN-19** — IF uma inserção em sacola é recusada por conter cliente ou produto de outra loja THEN o sistema SHALL manter a tabela `bag_products` sem nenhum registro novo.

**Independent Test**: A cadastra um produto; B tenta vender esse produto e inseri-lo numa sacola; ambas falham com 404 e o estoque de A não muda.

---

### P1: Regras de unicidade e numeração por loja ⭐ MVP

**User Story**: Como dona de um brechó, quero que a numeração das vendas e as regras de duplicidade considerem só a minha loja, para que outro brechó não interfira no meu cadastro.

**Why P1**: As regras atuais (`sale_id` global, e-mail de cliente único no banco inteiro, uma sacola ativa por cliente) passariam a bloquear ou vazar entre lojas.

**Acceptance Criteria**:

1. **TEN-20** — WHEN a primeira venda de uma loja é registrada THEN o sistema SHALL gravá-la com `sale_id` igual a 1, independente das vendas de outras lojas.
2. **TEN-21** — WHEN uma loja registra uma nova venda THEN o sistema SHALL gravá-la com `sale_id` igual ao maior `sale_id` daquela loja mais 1.
3. **TEN-22** — WHEN um usuário cadastra um cliente com o mesmo e-mail de um cliente de outra loja THEN o sistema SHALL criar o cliente e responder HTTP 201.
4. **TEN-23** — IF um usuário cadastra um cliente com o e-mail de outro cliente da própria loja THEN o sistema SHALL responder HTTP 409 com a mensagem atual de `ClientAlreadyExistsError`.

**Independent Test**: A registra duas vendas (sale_id 1 e 2); B registra a primeira venda e recebe sale_id 1. A e B cadastram clientes com o mesmo e-mail, ambos aceitos.

---

### P1: Identidade do tenant vem do token ⭐ MVP

**User Story**: Como dona de um brechó, quero que a loja de cada requisição seja decidida pelo meu login, para que ninguém consiga se passar por outra loja alterando a requisição.

**Why P1**: Todos os critérios anteriores dependem de um `user_id` confiável.

**Acceptance Criteria**:

1. **TEN-24** — IF o token válido não contém `sub` THEN o sistema SHALL responder HTTP 401 com a mensagem "Invalid token".
2. **TEN-25** — WHEN um usuário recém-cadastrado se autentica e lista clientes, produtos ou sacolas THEN o sistema SHALL devolver listas vazias.
3. **TEN-26** — The system SHALL manter os caminhos e payloads de entrada das rotas listadas em `.claude/rules/api-contract.md` e não remover nem renomear nenhum campo das respostas dessas rotas.

**Independent Test**: Cadastrar usuário novo, autenticar e listar os três recursos (vazios); enviar token assinado sem `sub` e receber 401.

---

### P1: Cliente excluído é inexistente nas operações de sacola e venda ⭐ MVP

**User Story**: Como dona de um brechó, quero que um cliente que excluí não receba sacola nem venda nova, para que o cadastro removido não volte a acumular histórico.

**Why P1**: Formaliza o Edge Case de cliente excluído, que o Verifier encontrou sem critério nem teste em 2026-12-05.

**Acceptance Criteria**:

1. **TEN-27** — IF um usuário referencia um cliente excluído logicamente da própria loja ao criar sacola, consultar sacola ativa, inserir produtos em sacola ou registrar venda THEN o sistema SHALL responder HTTP 404 com a mensagem "Client not found".

**Independent Test**: Excluir um cliente sem sacola ativa e tentar cada uma das quatro operações com o `client_id` dele; todas respondem 404.

---

## Edge Cases

- IF um usuário referencia um cliente excluído logicamente da própria loja THEN o sistema SHALL tratá-lo como de outra loja: HTTP 404 "Client not found" (comportamento de STAB-22 preservado).
- WHEN duas lojas criam produtos com a mesma `description` THEN o sistema SHALL aceitar ambos (sem regra de unicidade em produto).
- IF um cliente de A tem sacola ativa THEN o sistema SHALL não impedir que um cliente de B com o mesmo e-mail abra a sua (a regra `ClientAreadyHaveActiveBag` é por `client_id`, que já é por loja).

---

## Implicit-requirement sweep

| Dimension | Resolution |
| --------- | ---------- |
| Input validation & bounds | `user_id` nunca é lido do input (TEN-02) |
| Failure / partial-failure states | Recusas por outra loja não gravam nada (TEN-11, 13, 15, 16, 19) |
| Idempotency / retry | N/A because a feature não altera a semântica de retry das operações existentes |
| Auth boundaries | TEN-06 a TEN-10, TEN-24 |
| Concurrency / ordering | `sale_id` por loja herda a corrida já existente do `sale_id` global (registrada em Deferred Ideas como "geração atômica de `sale_id`"); N/A para esta feature |
| Data lifecycle | N/A because não há exclusão de conta; exclusão lógica segue AD-002 dentro da loja |
| Observability | N/A because o projeto não tem logging estruturado e a feature não exige |
| External-dependency failure | N/A because não há chamada externa |
| State-transition integrity | TEN-11 (entrega de sacola de outra loja não muda estado) |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| TEN-01 | P1: Dados isolados por loja | Implementing | Implemented (T1, T3, T4, T6, T9) |
| TEN-02 | P1: Dados isolados por loja | Implementing | Implemented (T2) |
| TEN-03 | P1: Dados isolados por loja | Implementing | Implemented (T3) |
| TEN-04 | P1: Dados isolados por loja | Implementing | Implemented (T4) |
| TEN-05 | P1: Dados isolados por loja | Implementing | Implemented (T5) |
| TEN-06 | P1: Dados isolados por loja | Implementing | Implemented (T3) |
| TEN-07 | P1: Dados isolados por loja | Implementing | Implemented (T4) |
| TEN-08 | P1: Dados isolados por loja | Implementing | Implemented (T5) |
| TEN-09 | P1: Dados isolados por loja | Implementing | Implemented (T10) |
| TEN-10 | P1: Dados isolados por loja | Implementing | Implemented (T7) |
| TEN-11 | P1: Dados isolados por loja | Implementing | Implemented (T5) |
| TEN-12 | P1: Operações compostas não cruzam lojas | Implementing | Implemented (T6) |
| TEN-13 | P1: Operações compostas não cruzam lojas | Implementing | Implemented (T6) |
| TEN-14 | P1: Operações compostas não cruzam lojas | Implementing | Implemented (T4) |
| TEN-15 | P1: Operações compostas não cruzam lojas | Implementing | Implemented (T4) |
| TEN-16 | P1: Operações compostas não cruzam lojas | Implementing | Implemented (T11) |
| TEN-17 | P1: Operações compostas não cruzam lojas | Implementing | Implemented (T4) |
| TEN-18 | P1: Operações compostas não cruzam lojas | Implementing | Implemented (T8) |
| TEN-19 | P1: Operações compostas não cruzam lojas | Implementing | Implemented (T8) |
| TEN-20 | P1: Unicidade e numeração por loja | Implementing | Implemented (T9) |
| TEN-21 | P1: Unicidade e numeração por loja | Implementing | Implemented (T9) |
| TEN-22 | P1: Unicidade e numeração por loja | Implementing | Implemented (T3) |
| TEN-23 | P1: Unicidade e numeração por loja | Implementing | Implemented (T3) |
| TEN-24 | P1: Identidade do tenant vem do token | Implementing | Implemented (T2) |
| TEN-25 | P1: Identidade do tenant vem do token | Implementing | Implemented (T3, T4, T5) |
| TEN-26 | P1: Identidade do tenant vem do token | Implementing | Implemented (T12) |
| TEN-27 | P1: Cliente excluído é inexistente | Implementing | Implemented (verification fix) |

**Coverage:** 27 total, 27 mapped to tasks (TEN-27 to the verification fix), 0 unmapped

---

## Sources

- `.specs/features/backend-stabilization/context.md` - Deferred Ideas: "Multi-tenant (`user_id` em produtos, clientes, vendas e sacolas)"
- `.specs/STATE.md` - AD-001 (efeito multi-repositório em método transacional), AD-002 (exclusão lógica)
- Decisões do usuário em 2026-12-05 (tenant = User, banco limpo, 404 em acesso cruzado, cadastro aberto, `sale_id` por loja, e-mail de cliente único por loja)

---

## Success Criteria

- [ ] Com dois usuários cadastrados, nenhuma rota protegida devolve ou altera dado de um para o outro
- [ ] O frontend atual funciona sem nenhuma alteração após o deploy
- [ ] `npx vitest run` cobre os 26 critérios com repositórios in-memory
