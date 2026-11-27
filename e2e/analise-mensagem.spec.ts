import { examinarExemplo, expect, IA_GOLPE, IA_NORMAL, semRolagemLateral, simularIA, test } from './ajudantes'

test.describe('Análise de mensagem', () => {
  test('golpe: laudo crítico com carimbo, trechos marcados e recomendações', async ({ page }) => {
    await simularIA(page, IA_GOLPE)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Falso parente')

    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await expect(laudo.getByRole('heading', { name: 'Golpe quase certo.' })).toBeVisible()
    await expect(laudo.getByText('Falso parente', { exact: true })).toBeVisible()
    await expect(laudo.locator('.carimbo')).toBeVisible()
    await expect(laudo.getByRole('meter')).toHaveAttribute('aria-valuenow', '96')
    await expect(laudo.locator('mark.destaque').first()).toBeVisible()
    await expect(laudo.locator('mark.destaque', { hasText: 'Troquei de número' })).toBeVisible()
    await expect(laudo.getByText('Ligue para o número antigo da pessoa.')).toBeVisible()
    await expect(laudo.getByText('Examinado por inteligência artificial')).toBeVisible()
    await semRolagemLateral(page)
  })

  test('mensagem normal: risco baixo e sem marcações', async ({ page }) => {
    await simularIA(page, IA_NORMAL)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Mensagem normal')
    await expect(laudo).toHaveAttribute('data-nivel', 'baixo')
    await expect(laudo.getByRole('heading', { name: 'Sem sinais de golpe.' })).toBeVisible()
    await expect(laudo.locator('mark.destaque')).toHaveCount(0)
  })

  test('se a IA disser "baixo" para um golpe óbvio, o resultado não é rebaixado', async ({ page }) => {
    await simularIA(page, IA_NORMAL)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Falso parente')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
  })

  test('mostra a animação de exame enquanto analisa', async ({ page }) => {
    await page.route('**/firebasevertexai.googleapis.com/**', async (route) => {
      await new Promise((r) => setTimeout(r, 1500))
      await route.fulfill({
        json: { candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(IA_GOLPE) }] }, finishReason: 'STOP' }] },
      })
    })
    await page.goto('/')
    await page.getByRole('button', { name: 'Falso parente', exact: true }).click()
    await page.getByRole('button', { name: /^Examinar/ }).click()
    await expect(page.getByRole('status').getByText('Examinando…')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Examinando…' })).toBeDisabled()
    await expect(page.locator('.laudo')).toBeVisible({ timeout: 20_000 })
  })

  test('campo vazio mostra aviso e não analisa', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /^Examinar/ }).click()
    await expect(page.getByRole('alert')).toHaveText('Cole a mensagem que você recebeu.')
    await expect(page.locator('.laudo')).toHaveCount(0)
  })

  test('Ctrl+Enter também examina', async ({ page }) => {
    await simularIA(page, IA_GOLPE)
    await page.goto('/')
    await page.getByLabel(/Mensagem recebida/).fill('Oi mãe, troquei de número, me faz um pix?')
    await page.getByLabel(/Mensagem recebida/).press('Control+Enter')
    await expect(page.locator('.laudo')).toBeVisible({ timeout: 20_000 })
  })

  test('recomendações podem ser marcadas como feitas', async ({ page }) => {
    await simularIA(page, IA_GOLPE)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Mensagem', 'Falso parente')
    const tarefa = laudo.getByRole('checkbox', { name: 'Ligue para o número antigo da pessoa.' })
    await laudo.getByText('Ligue para o número antigo da pessoa.').click()
    await expect(tarefa).toBeChecked()
  })

  test('"Nova análise" limpa o campo e volta ao início', async ({ page }) => {
    await simularIA(page, IA_GOLPE)
    await page.goto('/')
    await examinarExemplo(page, 'Mensagem', 'Falso parente')
    await page.getByRole('button', { name: 'Nova análise' }).click()
    await expect(page.locator('.laudo')).toHaveCount(0)
    await expect(page.getByLabel(/Mensagem recebida/)).toHaveValue('')
  })
})

test.describe('Compartilhar', () => {
  test('"Avisar alguém" copia o resultado quando não há compartilhamento nativo', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'permissão de área de transferência só no Chromium')
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await simularIA(page, IA_GOLPE)
    await page.goto('/')
    await examinarExemplo(page, 'Mensagem', 'Falso parente')
    await page.getByRole('button', { name: 'Avisar alguém' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Resultado copiado' })).toBeVisible()
    const copiado = await page.evaluate(() => navigator.clipboard.readText())
    expect(copiado).toContain('GOLPE QUASE CERTO (96/100)')
    expect(copiado).toContain('Falso parente')
  })
})
