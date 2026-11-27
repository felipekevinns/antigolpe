import QRCode from 'qrcode'
import { examinarExemplo, expect, semRolagemLateral, simularIA, test, type RespostaIA } from './ajudantes'

const IA_SUSPEITO: RespostaIA = {
  nivel: 'alto',
  pontuacao: 60,
  resumo: 'Mensagem suspeita.',
  tipoGolpe: 'Cobrança falsa',
  sinais: [{ titulo: 'Urgência', descricao: 'Pressão para pagar.', gravidade: 'media' }],
  recomendacoes: ['Pague só pelo app oficial.'],
}

test.describe('Pix, boleto e telefone', () => {
  test('Pix copia e cola: mostra para quem vai o dinheiro e alerta a divergência', async ({ page }) => {
    await simularIA(page, IA_SUSPEITO)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Pix copia e cola')
    const cartao = laudo.locator('.conferencia', { hasText: 'Pix copia e cola' })
    await expect(cartao).toContainText('MARCOS P SANTOS')
    await expect(cartao).toContainText('CUIABA')
    await expect(cartao).toContainText('R$ 487,30')
    await expect(cartao).toContainText('Código íntegro')
    await expect(laudo.locator('.sinal').first()).toContainText('O Pix não vai para a empresa citada')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await semRolagemLateral(page)
  })

  test('boleto adulterado: números não conferem e risco crítico', async ({ page }) => {
    await simularIA(page, IA_SUSPEITO)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Boleto adulterado')
    const cartao = laudo.locator('.conferencia', { hasText: 'Boleto bancário' })
    await expect(cartao).toContainText('Números não conferem')
    await expect(cartao).toContainText('Bradesco')
    await expect(laudo.locator('.sinal').first()).toContainText('Boleto com números que não conferem')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
  })

  test('número de outro país é identificado', async ({ page }) => {
    await simularIA(page, IA_SUSPEITO)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Número de fora')
    await expect(laudo.locator('.sinal', { hasText: 'Número de outro país' })).toContainText('Indonésia')
  })

  test('conferências funcionam sem IA (verificador local)', async ({ page }) => {
    await simularIA(page, 'falha')
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Pix copia e cola')
    await expect(laudo.getByText('Examinado pelo verificador local')).toBeVisible()
    await expect(laudo.locator('.conferencia')).toContainText('MARCOS P SANTOS')
  })
})

test.describe('QR Code no print', () => {
  test('lê o QR Code e analisa o link que está nele', async ({ page }) => {
    let pedidoParaIA = ''
    await page.route('**/firebasevertexai.googleapis.com/**', (route) => {
      pedidoParaIA = route.request().postData() ?? ''
      return route.fulfill({
        json: { candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(IA_SUSPEITO) }] }, finishReason: 'STOP' }] },
      })
    })
    const png = await QRCode.toBuffer('http://correios-taxa-entrega.top/pagar', { width: 360, margin: 2 })
    await page.goto('/')
    await page.getByRole('tab', { name: /Print/ }).click()
    await page.locator('input[type=file]').setInputFiles({ name: 'qr.png', mimeType: 'image/png', buffer: png })
    await expect(page.getByText('QR Code detectado')).toBeVisible()
    await page.getByRole('button', { name: 'Examinar print' }).click()

    const laudo = page.locator('.laudo')
    await expect(laudo).toBeVisible({ timeout: 20_000 })
    await expect(laudo.locator('.conferencia--qr')).toContainText('correios-taxa-entrega.top/pagar')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    expect(pedidoParaIA, 'a IA deveria receber o conteúdo do QR Code').toContain('correios-taxa-entrega.top')
  })

  test('QR Code com Pix: mostra o recebedor mesmo sem IA', async ({ page }) => {
    await simularIA(page, 'falha')
    const pix =
      '00020126530014br.gov.bcb.pix0131pagamentos.fatura2026@gmail.com5204000053039865406487.305802BR5915MARCOS P SANTOS6006CUIABA62070503***6304024F'
    const png = await QRCode.toBuffer(pix, { width: 420, margin: 2 })
    await page.goto('/')
    await page.getByRole('tab', { name: /Print/ }).click()
    await page.locator('input[type=file]').setInputFiles({ name: 'pix.png', mimeType: 'image/png', buffer: png })
    await page.getByRole('button', { name: 'Examinar print' }).click()
    const laudo = page.locator('.laudo')
    await expect(laudo).toBeVisible({ timeout: 20_000 })
    await expect(laudo.locator('.conferencia', { hasText: 'Pix copia e cola' })).toContainText('MARCOS P SANTOS')
  })
})

test.describe('Quiz "Golpe ou não?"', () => {
  test('responder todas mostra o placar e permite jogar de novo', async ({ page }) => {
    await page.goto('/#/quiz')
    await expect(page.getByRole('heading', { name: 'Golpe ou não?' })).toBeVisible()

    // Primeira mensagem é golpe (falso parente): acerta.
    await page.getByRole('button', { name: 'É golpe' }).click()
    await expect(page.getByText('Você acertou!')).toBeVisible()
    await expect(page.locator('.quiz__selo')).toHaveText('Golpe')

    for (let i = 1; i < 10; i++) {
      await page.getByRole('button', { name: /Próxima mensagem|Ver resultado/ }).click()
      await page.getByRole('button', { name: 'Parece legítima' }).click()
    }
    await page.getByRole('button', { name: 'Ver resultado' }).click()
    // 1 acerto + 3 legítimas entre as 9 restantes = 4.
    await expect(page.locator('.quiz__placar')).toHaveText('4/10')
    await semRolagemLateral(page)

    await page.getByRole('button', { name: 'Jogar de novo' }).click()
    await expect(page.getByRole('button', { name: 'É golpe' })).toBeVisible()
  })

  test('errar mostra a explicação e as pistas', async ({ page }) => {
    await page.goto('/#/quiz')
    await page.getByRole('button', { name: 'Parece legítima' }).click()
    await expect(page.getByText('Não foi dessa vez.')).toBeVisible()
    await expect(page.locator('.quiz__pistas li')).toHaveCount(3)
  })

  test('quiz aparece no menu', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: /Quiz/ }).click()
    await expect(page.getByRole('heading', { name: 'Golpe ou não?' })).toBeVisible()
  })
})

test.describe('App instalável', () => {
  test('manifesto e ícones estão publicados', async ({ page, request }) => {
    await page.goto('/')
    const href = await page.locator('link[rel=manifest]').getAttribute('href')
    expect(href).toBeTruthy()
    const manifesto = await (await request.get(href!)).json()
    expect(manifesto).toMatchObject({ short_name: 'AntiGolpe', display: 'standalone', lang: 'pt-BR' })
    for (const icone of manifesto.icons) expect((await request.get(icone.src)).ok()).toBe(true)
    expect((await request.get('/icons/apple-touch-icon.png')).ok()).toBe(true)
  })
})
