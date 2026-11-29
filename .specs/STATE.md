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

## Handoff

[nenhuma pausa registrada]
