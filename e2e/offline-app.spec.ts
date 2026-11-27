import { expect, test } from '@playwright/test'

// Este arquivo testa o app instalável de verdade, então permite o service worker.
test.use({ serviceWorkers: 'allow' })

test('depois da primeira visita, o site abre e analisa mesmo sem internet', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service worker testado no Chromium')
  await context.route(/googleapis\.com/, (route) => route.abort('blockedbyclient'))

  await page.goto('/')
  // Espera o service worker terminar de guardar o site.
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }))
    }
    return reg.active?.state
  })

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Examine antes')

  await page.getByRole('button', { name: 'Taxa dos Correios', exact: true }).click()
  await page.getByRole('button', { name: /^Examinar/ }).click()
  const laudo = page.locator('.laudo')
  await expect(laudo).toBeVisible({ timeout: 20_000 })
  await expect(laudo.getByText('Examinado pelo verificador local')).toBeVisible()

  await page.goto('/#/quiz')
  await expect(page.getByRole('heading', { name: 'Golpe ou não?' })).toBeVisible()
  await context.setOffline(false)
})
