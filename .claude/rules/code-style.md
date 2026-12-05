# Estilo de código

Siga o que já existe nos arquivos vizinhos antes de qualquer preferência pessoal.

- **ESLint**: `@rocketseat/eslint-config/node` com `camelcase: "off"`. Rodar: `npx eslint src --ext .ts`.
- Sem ponto e vírgula, aspas simples, trailing comma — padrão do config acima.
- **Nomes de arquivo em kebab-case**: `create-bag-use-case.ts`, `i-bag-repository.ts`, `in-memory-bag-repository.ts`, `*-controller.ts`, `*.spec.ts`.
- **Campos de domínio em `snake_case`** (`client_id`, `is_delivered`, `instagram_name`, `stock_type`, `total_amount`) porque espelham as colunas do Prisma e são consumidos assim pelo frontend. **Não "arrumar" para camelCase** — isso quebra o frontend.
- Classes em PascalCase; interfaces de repositório com prefixo `I` (`IBagRepository`, `IProductRepository`).
- Tipos de entrada/saída de use case ficam no próprio arquivo do use case (`interface XUseCaseRequest` / `XUseCaseResponse`).
- Validação de entrada **sempre com Zod no controller**, nunca no use case:
  ```ts
  const bodySchema = z.object({ client_id: z.string() })
  const data = bodySchema.parse(request.body)
  ```
  `ZodError` já é tratado globalmente em `app.ts` → `400 { message: 'Validation error.', issues }`.
- Comentários em português, só quando explicam um "porquê" não óbvio. `TODO:` é aceito para dívida conhecida.
- **Não editar `build/`** — é saída do tsup e está versionada por acidente histórico.
