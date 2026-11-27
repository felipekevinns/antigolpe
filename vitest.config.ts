import { defineConfig } from 'vitest/config'

// Testes de unidade ficam em src/. Os de ponta a ponta (e2e/) rodam pelo Playwright.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
})
