# Testes

Vitest, `globals: true`, ambiente `node`, alias `@/` resolvido por `vite-tsconfig-paths` (`vitest.config.mjs`).

- Local: `src/use-cases/test/<nome>-use-case.spec.ts`.
- Escopo atual: **testes unitários de use case**. Não há teste e2e/integração — não há banco de teste configurado.
- Comando: `npm test` (watch). Para verificar de uma vez: `npx vitest run`.
- CI roda `npm run test` em PR para `main` (`.github/workflows/continuos-integrations.yml`) e no push para `main` (`continuos-delivery.yml`).

## Padrão de spec

```ts
import { InMemoryBagRepository } from '@/repositories/in-memory/in-memory-bag-repository'
import { describe, it, expect, beforeEach } from 'vitest'
import { CreateBagUseCase } from '../create-bag-use-case'

let bagRepository: InMemoryBagRepository
let createBagUseCase: CreateBagUseCase

describe('CreateBagUseCase', () => {
  beforeEach(() => {
    bagRepository = new InMemoryBagRepository()
    createBagUseCase = new CreateBagUseCase(bagRepository)
  })

  it('should create a new bag if client does not have an active bag', async () => { ... })
})
```

## Regras

1. **Sempre usar a implementação `in-memory`** do repositório. Nunca mockar o Prisma nem tocar no banco em teste unitário.
2. Instanciar repositório e use case no `beforeEach` — zero estado compartilhado entre testes.
3. Testar o caminho feliz **e** o erro de domínio:
   ```ts
   await expect(() => useCase.execute(data)).rejects.toBeInstanceOf(ClientAreadyHaveActiveBag)
   ```
4. IDs em teste vêm de `randomUUID()` (`node:crypto`), não de strings fixas.
5. Descrições de `it` em inglês (padrão já adotado nas specs existentes).
6. **Todo use case novo nasce com spec.** Use case sem teste não entra em PR.
