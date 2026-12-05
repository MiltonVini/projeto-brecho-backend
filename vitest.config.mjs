import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    environment: 'node',
    // SPEC_DEVIATION: exclusao de build/ nao consta no Done when de T1
    // Reason: o tsup compila os .spec para build/ e o vitest passava a rodar
    // os compilados, deixando o gate da task nao deterministico
    exclude: ['**/node_modules/**', '**/build/**'],
  },
})
