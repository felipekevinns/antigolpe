import { defineConfig, devices } from '@playwright/test'

/**
 * Teste "ao vivo": usa o site publicado, a IA real (Gemini) e o Google Safe Browsing real.
 * Gasta um pouco da cota gratuita — rode na véspera e no dia da apresentação.
 * Uso: npm run test:ao-vivo
 */
export default defineConfig({
  testDir: './e2e-ao-vivo',
  workers: 1,
  retries: 1,
  timeout: 90_000,
  reporter: [['list']],
  use: {
    baseURL: process.env.SITE_URL ?? 'https://iaantigolpe.web.app',
    locale: 'pt-BR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'ao-vivo', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
})
