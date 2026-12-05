# CLAUDE.md — Projeto Brechó (API)

Backend da aplicação de gestão de brechó (**Unusual Shop**): controle de **produtos**, **clientes**, **vendas** e **sacolinhas (bags)**.
Repositório: `https://github.com/MiltonVini/projeto-brecho-v2.git`

## Contexto do domínio

Em brechós é comum o cliente comprar várias peças ao longo do tempo e "guardar" tudo em uma **sacola virtual (bag)**. A entrega só acontece quando o cliente decide fechar a sacola — tudo vai em um único frete.

Regras de domínio que já existem no código:

- Um cliente só pode ter **uma bag ativa** (`is_delivered = false`) por vez — `ClientAreadyHaveActiveBag`.
- Um produto só pode ser associado a uma bag **depois de vendido** — `ProductNotSold`.
- `stock_type = 'single'` força `stock = 1` (peça única); `multiple` usa o estoque informado.
- Entregar a bag é um `PATCH /bags/:bag_id` que seta `is_delivered` e `delivered_at`.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Runtime | Node.js 20+, ESM (`"type": "module"`) |
| HTTP | Fastify 5 (`@fastify/cors`, `@fastify/jwt`) |
| ORM | Prisma 5 + PostgreSQL |
| Validação | Zod |
| Auth | JWT (`jsonwebtoken` + `bcryptjs`) |
| Testes | Vitest |
| Build | tsup (`src` → `build`) |
| Lint | ESLint + `@rocketseat/eslint-config/node` |

## Comandos

```bash
npm run start:dev   # tsx watch src/server.ts  (porta 3333)
npm test            # vitest (watch); use `npx vitest run` em CI/verificação
npm run build       # tsup src --out-dir build
npx prisma generate # após qualquer mudança no schema
npx prisma migrate dev --name <nome_em_snake_case>
docker compose up   # Postgres (bitnami) + app
```

## Variáveis de ambiente

Validadas por Zod em `src/env/index.ts` — a aplicação **não sobe** se faltar alguma:
`DATABASE_URL`, `JWT_SECRET`, `EXPIRES_IN`, `NODE_ENV` (`dev` | `test` | `production`), `PORT` (default 3333), `CORS_ORIGINS` (opcional, lista separada por vírgula; default `http://127.0.0.1:5173,https://www.unusualshop.com.br`).

## Projeto relacionado (frontend)

Este backend é consumido pelo **projeto-brecho-frontend** (React + Vite + Tailwind):

- Local: `/home/milton/projeto-brecho-frontend`
- Repo: `https://github.com/MiltonVini/projeto-brecho-frotend.git`
- Instruções do frontend: `/home/milton/projeto-brecho-frontend/CLAUDE.md` (regras em `.claude/rules/`, com `integracao-backend.md` espelhando este contrato)

**Qualquer mudança de contrato aqui (rota, payload, status code, nome de campo) quebra o frontend.** Veja `@.claude/rules/api-contract.md` antes de alterar controllers.

Existe também um **email-service** separado (`/home/milton/email-service`, Express + Resend/Nodemailer), consumido direto pelo frontend — o backend não fala com ele.

## Regras

@.claude/rules/architecture.md
@.claude/rules/code-style.md
@.claude/rules/database.md
@.claude/rules/testing.md
@.claude/rules/api-contract.md
@.claude/rules/git-workflow.md
