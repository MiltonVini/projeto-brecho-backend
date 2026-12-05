# STATE

## Decisions

### AD-001
- **Decision**: Operações que escrevem em mais de um repositório calculam o efeito completo no use case e o entregam a um único método transacional do repositório.
- **Reason**: Mantém a regra de negócio no use case, onde os repositórios in-memory a testam sem banco, e concentra a atomicidade na camada que conhece o Prisma. Não exige mudar a assinatura dos demais repositórios.
- **Trade-off**: Abre mão de um Unit of Work genérico; cada operação multi-repositório precisa do seu próprio método transacional, e o in-memory precisa aplicar o efeito de uma vez para espelhar o comportamento.
- **Scope**: Todos os use cases do backend que persistem em mais de uma tabela.
- **Date**: 2026-11-28
- **Status**: active

### AD-002
- **Decision**: Produtos e clientes são removidos por exclusão lógica (`deleted_at`), nunca por exclusão física.
- **Reason**: `total_amount` das sacolas é calculado por junção com `products`; a exclusão física reescreveria o valor de vendas passadas e deixaria `sales` e `bag_products` órfãos, já que `sales` não tem chave estrangeira.
- **Trade-off**: Toda consulta de listagem passa a precisar do filtro `deleted_at IS NULL`; esquecer o filtro reintroduz o registro removido.
- **Scope**: Entidades com histórico transacional — `products` e `clients` hoje, `bags` se vier a ser removível.
- **Date**: 2026-11-28
- **Status**: active

### AD-003
- **Decision**: `price` e `cost` de um produto ficam imutáveis após a primeira venda registrada.
- **Reason**: O valor da sacola é derivado de `products.price` no momento da consulta, não do preço praticado na venda. Travar a edição é o que impede uma correção de catálogo de reescrever o total de sacolas já entregues.
- **Trade-off**: É contorno, não correção: a causa é o preço não ser congelado em `sales`. Enquanto não houver essa coluna, a usuária não consegue corrigir um preço digitado errado em produto já vendido.
- **Scope**: Edição de produtos; o módulo financeiro deve congelar o preço em `sales` e então superseder esta decisão.
- **Date**: 2026-11-28
- **Status**: active

### AD-004
- **Decision**: Isolamento multi-tenant por `user_id` explícito. O `ensureAuthenticated` grava o `sub` do JWT em `request.user_id`; o controller o repassa ao use case, e todo método de repositório que lê ou escreve dados de loja recebe `user_id` e filtra por ele. Acesso a recurso de outra loja responde 404 com o erro de "não encontrado" do recurso.
- **Reason**: O filtro fica visível em toda chamada, o TypeScript recusa chamada sem tenant, e os repositórios in-memory provam o isolamento nos testes unitários. Extensão Prisma automática foi descartada porque o `$queryRaw` escapa dela e os testes não a alcançam.
- **Trade-off**: Toda assinatura de repositório e de use case carrega `user_id`; um método Prisma novo que esqueça o `where` vaza dados sem que o in-memory acuse.
- **Scope**: Todo repositório e use case que toca `clients`, `products`, `bags`, `sales` ou `bag_products`. `user_id` nunca vem do corpo, da query ou dos parâmetros.
- **Date**: 2026-12-05
- **Status**: active

## Handoff

[nenhuma pausa registrada]
