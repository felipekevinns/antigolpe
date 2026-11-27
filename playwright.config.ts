import { defineConfig, devices } from '@playwright/test'

/**
 * Testes de ponta a ponta (e2e) contra a versão de produção do site, servida localmente.
 * A IA e o Google Safe Browsing são simulados: os testes são rápidos, estáveis
 * e não gastam a cota gratuita. Para testar o site publicado com a IA real,
 * use `npm run test:ao-vivo`.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'pt-BR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // O app offline (service worker) é testado à parte; nos demais testes ele ficaria guardando versões em cache.
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    // Cada rodada sobe o próprio servidor: duas rodadas ao mesmo tempo não interferem uma na outra
    // (a segunda avisa logo no início que a porta 4173 está em uso).
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
