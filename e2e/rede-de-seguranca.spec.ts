import { examinarExemplo, expect, simularIA, test } from './ajudantes'

/** O plano B do dia da apresentação: o site precisa funcionar mesmo sem IA ou sem internet. */
test.describe('Rede de segurança', () => {
  test('IA fora do ar: o verificador local assume', async ({ page }) => {
    await simularIA(page, 'falha')
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Falso banco')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await expect(laudo.getByText('Examinado pelo verificador local')).toBeVisible()
    await expect(laudo.locator('mark.destaque').first()).toBeVisible()
  })

  test('sem internet nenhuma: ainda gera o laudo', async ({ page, context }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await context.setOffline(true)
    const laudo = await examinarExemplo(page, 'Mensagem', 'Taxa dos Correios')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await expect(laudo.getByText('Examinado pelo verificador local')).toBeVisible()
    await context.setOffline(false)
  })

  test('sem internet, link também é analisado', async ({ page, context }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await context.setOffline(true)
    const laudo = await examinarExemplo(page, 'Link', 'Imita banco')
    await expect(laudo).toHaveAttribute('data-nivel', /alto|critico/)
    await expect(laudo.getByText('Examinado pelo verificador local')).toBeVisible()
    await context.setOffline(false)
  })

  test('IA respondendo lixo: o verificador local assume', async ({ page }) => {
    await page.route('**/firebasevertexai.googleapis.com/**', (route) =>
      route.fulfill({ json: { candidates: [{ content: { role: 'model', parts: [{ text: 'isto não é json' }] }, finishReason: 'STOP' }] } }),
    )
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Código do WhatsApp')
    await expect(laudo.getByText('Examinado pelo verificador local')).toBeVisible()
    await expect(laudo).toHaveAttribute('data-nivel', /alto|critico/)
  })
})
