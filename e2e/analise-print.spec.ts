import type { Page } from '@playwright/test'
import { expect, IA_GOLPE, simularIA, test } from './ajudantes'

/** Cria um "print" de verdade (PNG) dentro do navegador, com texto desenhado. */
async function gerarPrint(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 600
    c.height = 900
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#0b141a'
    ctx.fillRect(0, 0, 600, 900)
    ctx.fillStyle = '#ffffff'
    ctx.font = '28px sans-serif'
    ctx.fillText('Oi mãe, troquei de número', 30, 120)
    ctx.fillText('Me faz um pix urgente?', 30, 170)
    return c.toDataURL('image/png').split(',')[1]
  })
  return Buffer.from(base64, 'base64')
}

test.describe('Análise de print', () => {
  test('envia um print e recebe o laudo com a miniatura', async ({ page }) => {
    let imagemEnviada = false
    await page.route('**/firebasevertexai.googleapis.com/**', (route) => {
      imagemEnviada = JSON.stringify(route.request().postDataJSON()).includes('image/jpeg')
      return route.fulfill({
        json: { candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(IA_GOLPE) }] }, finishReason: 'STOP' }] },
      })
    })
    await page.goto('/')
    await page.getByRole('tab', { name: /Print/ }).click()
    await page.locator('input[type=file]').setInputFiles({ name: 'conversa.png', mimeType: 'image/png', buffer: await gerarPrint(page) })

    await expect(page.getByAltText('Prévia do print escolhido')).toBeVisible()
    await expect(page.getByText('conversa.png')).toBeVisible()
    await page.getByRole('button', { name: 'Examinar print' }).click()

    const laudo = page.locator('.laudo')
    await expect(laudo).toBeVisible({ timeout: 20_000 })
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await expect(laudo.getByAltText('Print enviado para análise')).toBeVisible()
    expect(imagemEnviada, 'a imagem deveria ir para a IA como JPEG comprimido').toBe(true)
  })

  test('sem print escolhido mostra aviso', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('tab', { name: /Print/ }).click()
    await page.getByRole('button', { name: 'Examinar print' }).click()
    await expect(page.getByRole('alert')).toHaveText('Escolha ou cole um print da conversa.')
  })

  test('arquivo que não é imagem é recusado', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('tab', { name: /Print/ }).click()
    await page.locator('input[type=file]').setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('oi') })
    await expect(page.getByRole('alert')).toContainText('Envie uma imagem')
  })

  test('IA fora do ar com print: mensagem amigável sugerindo colar o texto', async ({ page }) => {
    await simularIA(page, 'falha')
    await page.goto('/')
    await page.getByRole('tab', { name: /Print/ }).click()
    await page.locator('input[type=file]').setInputFiles({ name: 'conversa.png', mimeType: 'image/png', buffer: await gerarPrint(page) })
    await page.getByRole('button', { name: 'Examinar print' }).click()
    await expect(page.getByRole('alert')).toContainText('Tente colar o texto da mensagem', { timeout: 40_000 })
  })

  test('trocar e remover o print', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('tab', { name: /Print/ }).click()
    await page.locator('input[type=file]').setInputFiles({ name: 'conversa.png', mimeType: 'image/png', buffer: await gerarPrint(page) })
    await page.getByRole('button', { name: 'Remover' }).click()
    await expect(page.getByAltText('Prévia do print escolhido')).toHaveCount(0)
  })
})
