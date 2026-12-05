# Contrato da API (compartilhado com o frontend)

Consumido por `/home/milton/projeto-brecho-frontend` via `src/lib/axios.ts` (`VITE_API_URL`, default `http://localhost:3333`).
**Mudar qualquer coisa desta página exige mudança correspondente no frontend, no mesmo PR ou em PR imediatamente seguinte.**

## Rotas públicas

| Método | Rota | Corpo / resposta |
| --- | --- | --- |
| `POST` | `/users` | cadastro de usuário da aplicação |
| `POST` | `/authenticate` | `{ email, password }` → `{ authToken }` — o frontend salva em `localStorage.authToken` |
| `GET` | `/verify-token` | valida o token atual |

## Rotas protegidas (`Authorization: Bearer <token>`)

| Método | Rota |
| --- | --- |
| `GET` | `/clients` · `/clients/:id` · `/clients/:client_id/active-bag` |
| `POST` | `/clients` — `{ name, instagram_name, email }` |
| `GET` | `/products` · `/products/:id` |
| `POST` | `/products` — `{ description, price, cost, stock?, stock_type }` |
| `GET` | `/bags` · `/bags/:bag_id` |
| `POST` | `/bags` — `{ client_id }` · `/bags/products` |
| `PATCH` | `/bags/:bag_id` — marca como entregue |
| `GET` | `/sales/:bag_id` |
| `POST` | `/sales` |

## Convenções de resposta

- Campos em **`snake_case`** (`client_id`, `is_delivered`, `delivered_at`, `instagram_name`, `total_amount`). O frontend tipa exatamente assim em `src/contexts/bagContext.tsx` e `src/providers/bagProvider.tsx`.
- `POST` de criação → `201` sem corpo.
- Erro de validação (Zod) → `400 { message: 'Validation error.', issues }`.
- Conflito de regra de negócio → `409 { message }` (ex.: cliente já tem bag ativa, produto não vendido, e-mail de cliente já usado na loja).
- Recurso inexistente, excluído logicamente ou de outra loja → `404 { message }` (`'Client not found'`, `'Product not found'`, `'Bag not found'`). Nunca revelar que o ID existe em outra loja.
- Não autenticado, ou token sem `sub` texto → `401 { message: 'Invalid token' }`.
- **Multi-tenant (AD-004):** o tenant é o `sub` do JWT, exposto como `request.user_id`. Nenhuma rota aceita `user_id` no corpo, query ou params. As respostas incluem `user_id` como campo aditivo.

## CORS

Origens liberadas via variável de ambiente `CORS_ORIGINS` (lista separada por vírgula, lida em `src/env/index.ts` e usada em `src/app.ts`). Sem a variável, o default é:

```
CORS_ORIGINS=http://127.0.0.1:5173,https://www.unusualshop.com.br
```

No deploy (Render), incluir a URL do frontend na Vercel, ex.: `https://<projeto>.vercel.app`.

O Vite dev server sobe em `5173`. Se abrir o frontend em `http://localhost:5173` (e não `127.0.0.1`), a requisição é bloqueada — ou acessa por `127.0.0.1`, ou adiciona a origem em `CORS_ORIGINS`.

## Checklist ao mexer em um endpoint

- [ ] Procurar o uso no frontend (`grep -rn "/bags" /home/milton/projeto-brecho-frontend/src`)
- [ ] Ajustar as interfaces TS correspondentes no frontend
- [ ] Conferir se o status code novo é tratado lá
- [ ] Atualizar esta tabela e a cópia em `/home/milton/projeto-brecho-frontend/.claude/rules/integracao-backend.md`
