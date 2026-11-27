import { expect, test, type Page } from '@playwright/test'

/**
 * Checagem do site publicado com IA real e Google Safe Browsing real.
 * Rode antes da apresentação: npm run test:ao-vivo
 */

async function examinar(page: Page, aba: 'Mensagem' | 'Link', exemplo: string) {
  await page.getByRole('tab', { name: new RegExp(aba) }).click()
  await page.getByRole('button', { name: exemplo, exact: true }).click()
  const inicio = Date.now()
  await page.getByRole('button', { name: /^Examinar/ }).click()
  const laudo = page.locator('.laudo')
  await expect(laudo).toBeVisible({ timeout: 45_000 })
  test.info().annotations.push({ type: 'tempo', description: `${exemplo}: ${((Date.now() - inicio) / 1000).toFixed(1)}s` })
  return laudo
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Examine antes')
})

test('IA real identifica o golpe do falso parente', async ({ page }) => {
  const laudo = await examinar(page, 'Mensagem', 'Falso parente')
  await expect(laudo.getByText('Examinado por inteligência artificial'), 'a IA não respondeu — caiu no verificador local').toBeVisible()
  await expect(laudo).toHaveAttribute('data-nivel', 'critico')
})

test('IA real não acusa mensagem normal', async ({ page }) => {
  const laudo = await examinar(page, 'Mensagem', 'Mensagem normal')
  await expect(laudo.getByText('Examinado por inteligência artificial')).toBeVisible()
  await expect(laudo).toHaveAttribute('data-nivel', 'baixo')
})

test('Google Safe Browsing real reconhece o endereço de teste', async ({ page }) => {
  const laudo = await examinar(page, 'Link', 'Denunciado ao Google')
  await expect(laudo.locator('.lista-google'), 'a consulta ao Google falhou (chave ou restrição?)').toContainText('Consta como perigoso')
  await expect(laudo).toHaveAttribute('data-nivel', 'critico')
})

test('golpe da letra estrangeira é crítico', async ({ page }) => {
  const laudo = await examinar(page, 'Link', 'Letra estrangeira')
  await expect(laudo).toHaveAttribute('data-nivel', 'critico')
  await expect(laudo.getByText('Como você vê')).toBeVisible()
})

test('Pix copia e cola mostra o recebedor real', async ({ page }) => {
  const laudo = await examinar(page, 'Mensagem', 'Pix copia e cola')
  await expect(laudo.locator('.conferencia')).toContainText('MARCOS P SANTOS')
  await expect(laudo).toHaveAttribute('data-nivel', 'critico')
})

test('quiz abre e responde', async ({ page }) => {
  await page.goto('/#/quiz')
  await page.getByRole('button', { name: 'É golpe' }).click()
  await expect(page.getByText('Você acertou!')).toBeVisible()
})

test('app instalável: manifesto publicado', async ({ page, request }) => {
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  const manifesto = await (await request.get(href!)).json()
  expect(manifesto.short_name).toBe('AntiGolpe')
})
