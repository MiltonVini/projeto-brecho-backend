# Arquitetura

Clean Architecture simplificada em 3 camadas. O fluxo é sempre **Controller → Use Case → Repository**.

```
src/
├── http/controllers/<recurso>/   # HTTP: parse/validação (Zod), status codes, instancia as dependências
│   ├── routes.ts                 # registro das rotas do recurso
│   └── *-controller.ts
├── use-cases/                    # regra de negócio, agnóstica de HTTP e de Prisma
│   ├── errors/                   # erros de domínio (classes que estendem Error)
│   └── test/                     # specs dos use-cases
├── repositories/
│   ├── i-*.ts                    # interface + tipos de input/output do repositório
│   ├── prisma/                   # implementação real
│   └── in-memory/                # implementação fake usada nos testes
├── middlewares/                  # ensure-authenticated (JWT)
├── lib/prisma.ts                 # PrismaClient singleton
├── env/index.ts                  # env validado com Zod
├── app.ts                        # Fastify: cors, jwt, rotas públicas/protegidas, error handler
└── server.ts                     # listen
```

## Regras obrigatórias

1. **Use case nunca importa Prisma nem tipos do Fastify.** Ele recebe a interface do repositório pelo construtor:
   ```ts
   export class CreateBagUseCase {
     constructor(private bagRepository: IBagRepository) {}
     async execute(data: BagUseCaseRequest) { ... }
   }
   ```
2. **Controller é quem monta as dependências** (`new PrismaBagRepository()` → `new CreateBagUseCase(repo)`). Não existe container de DI.
3. **Toda nova operação de persistência começa pela interface** `src/repositories/i-*.ts`, e precisa ser implementada nas **duas** classes: `prisma/` e `in-memory/`. Se a `in-memory` ficar desatualizada, o TypeScript quebra — isso é intencional.
4. **Erros de negócio são classes** em `src/use-cases/errors/`, lançadas pelo use case e traduzidas para HTTP no controller (`instanceof`). Nunca retornar status code de dentro do use case.
5. Imports internos usam o alias **`@/`** (= `src/`), configurado em `tsconfig.json` e resolvido nos testes por `vite-tsconfig-paths`.

## Adicionando um recurso novo

1. `src/repositories/i-<recurso>-repository.ts` — interface + tipos.
2. `src/repositories/prisma/<recurso>-repository.ts` e `src/repositories/in-memory/in-memory-<recurso>-repository.ts`.
3. `src/use-cases/<acao>-use-case.ts` (+ erros em `use-cases/errors/` se precisar).
4. `src/use-cases/test/<acao>-use-case.spec.ts` usando a implementação in-memory.
5. `src/http/controllers/<recurso>/<acao>-controller.ts` + registro em `<recurso>/routes.ts`.
6. Registrar o grupo de rotas em `src/app.ts` — **dentro do bloco protegido** (`preHandler: ensureAuthenticated`), a menos que seja rota pública de autenticação.

## Autenticação

- Rotas públicas (`appRoutes`): `POST /users`, `POST /authenticate`, `GET /verify-token`.
- Todo o resto roda dentro do plugin com `preHandler: ensureAuthenticated`, que valida o header `Authorization: Bearer <token>` e devolve `401 { message: 'Invalid token' }`.
- Senhas sempre com `bcryptjs` (`hash`/`compare`) — nunca comparar texto puro, nunca retornar `password_hash` em resposta.
