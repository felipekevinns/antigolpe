import { expect, semRolagemLateral, test } from './ajudantes'

test.describe('Navegação e páginas', () => {
  test('página inicial abre com título, abas e exemplos', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/AntiGolpe/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Examine antes')
    await expect(page.getByRole('tab')).toHaveText([/Mensagem/, /Print/, /Link/])
    await expect(page.getByRole('button', { name: 'Falso parente', exact: true })).toBeVisible()
    await semRolagemLateral(page)
  })

  test('menu leva para Histórico e Dicas e volta', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: /Histórico/ }).click()
    await expect(page.getByRole('heading', { name: 'Histórico' })).toBeVisible()
    await expect(page.getByText('Nenhuma análise ainda')).toBeVisible()
    await semRolagemLateral(page)

    await page.getByRole('link', { name: /Dicas/ }).click()
    await expect(page.getByRole('heading', { name: /Conheça o golpe/ })).toBeVisible()
    await semRolagemLateral(page)

    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Histórico' })).toBeVisible()
    await page.getByRole('link', { name: /Analisar/ }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Examine antes')
  })

  test('dicas: abrir um golpe mostra como funciona e como se proteger', async ({ page }) => {
    await page.goto('/#/dicas')
    const golpe = page.locator('details.golpe', { hasText: 'Clonagem do WhatsApp' })
    await golpe.locator('summary').click()
    await expect(golpe.getByText('Como se proteger')).toBeVisible()
    await expect(golpe.getByText(/Confirmação em duas etapas/)).toBeVisible()
    await expect(page.getByRole('heading', { name: /Caí num golpe/ })).toBeVisible()
  })

  test('texto digitado não se perde ao trocar de página', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel(/Mensagem recebida/).fill('texto que deve continuar aqui')
    await page.getByRole('link', { name: /Dicas/ }).click()
    await page.getByRole('link', { name: /Analisar/ }).click()
    await expect(page.getByLabel(/Mensagem recebida/)).toHaveValue('texto que deve continuar aqui')
  })
})
