# Git e CI/CD

## Branches

- `main` é a branch de produção — o push nela dispara o workflow de delivery.
- Trabalho em branch própria, no padrão já usado no repo: `Feat-<descricao>`, `Test-add-unit-tests`, `chore-<descricao>`.
- Integração em `main` via **Pull Request** (é o que dispara a CI).

## Mensagens de commit

Conventional Commits, frequentemente com gitmoji na frente:

```
:sparkles: feat: implement authenciation and jwt routes
:test_tube: test: add unit tests for creating bags, products and clients
:recycle: refactor: implement total amount on bag details query
ci: add unit tests for continuos integration workflow
```

Tipos em uso: `feat`, `refactor`, `test`, `ci`, `chore`. Mensagem em inglês, minúscula, imperativo.

**Só commitar/pushar quando o usuário pedir.**

## Workflows (`.github/workflows/`)

| Arquivo | Gatilho | O que faz |
| --- | --- | --- |
| `continuos-integrations.yml` | PR para `main` | Node 20, `npm install`, `npm run test` |
| `continuos-delivery.yml` | push em `main` | `npm run test`, `npx prisma generate`, `npm run build` |
| `discord-notifications.yml` | qualquer push | notifica o commit no Discord via webhook |

Secrets usados: `DATABASE_URL`, `JWT_SECRET`, `EXPIRES_IN`, `NODE_ENV`, `PORT`, `DISCORD_WEBHOOK`.

> Atenção: `npm test` roda o Vitest em modo watch. Se um dia a CI travar no passo de teste, trocar por `npx vitest run`.

## Nunca commitar

`.env`, credenciais, `data/postgresql/` (volume local do Postgres).
