import { examinarExemplo, expect, semRolagemLateral, simularGoogle, simularIA, test, type RespostaIA } from './ajudantes'

const IA_LINK_GOLPE: RespostaIA = {
  nivel: 'critico',
  pontuacao: 94,
  resumo: 'O endereço imita um banco para roubar dados.',
  tipoGolpe: 'Phishing',
  sinais: [{ titulo: 'Imita banco', descricao: 'Usa o nome do banco fora do site oficial.', gravidade: 'alta' }],
  recomendacoes: ['Não abra o link.'],
}

const IA_LINK_OK: RespostaIA = {
  nivel: 'baixo',
  pontuacao: 2,
  resumo: 'Endereço oficial.',
  tipoGolpe: 'Nenhum',
  sinais: [],
  recomendacoes: ['Continue atento.'],
}

test.describe('Análise de link', () => {
  test('mostra quem controla o site de verdade', async ({ page }) => {
    await simularIA(page, IA_LINK_GOLPE)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Link', 'Truque do @')
    await expect(laudo.locator('.link-real__dominio')).toHaveText('valores-receber.top')
    await expect(laudo.locator('.link-real__disfarce')).toHaveText('www.gov.br@')
    await expect(laudo.getByText(/Quem controla este site é/)).toBeVisible()
  })

  test('letras de outro alfabeto: mostra como você vê x como o computador lê', async ({ page }) => {
    await simularIA(page, IA_LINK_GOLPE)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Link', 'Letra estrangeira')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await expect(laudo.getByText('Como você vê')).toBeVisible()
    await expect(laudo.locator('.homografo__dominio--real')).toHaveText('xn--tau-ihd.com.br')
    await expect(laudo.locator('mark.homografo__letra')).toHaveText('і')
    await expect(laudo.getByText(/alfabeto cirílico/)).toBeVisible()
    await semRolagemLateral(page)
  })

  test('link denunciado ao Google: crítico e com selo "Consta como perigoso"', async ({ page }) => {
    await simularIA(page, IA_LINK_OK)
    await simularGoogle(page, 'encontrado')
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Link', 'Denunciado ao Google')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await expect(laudo.locator('.lista-google')).toContainText('Consta como perigoso')
    await expect(laudo.locator('.sinal').first()).toContainText('Denunciado pelo Google como perigoso')
  })

  test('site oficial: baixo e "Não consta" na lista do Google', async ({ page }) => {
    await simularIA(page, IA_LINK_OK)
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Link', 'Site oficial')
    await expect(laudo).toHaveAttribute('data-nivel', 'baixo')
    await expect(laudo.locator('.lista-google')).toContainText('Não consta')
  })

  test('Google fora do ar: análise segue sem o selo', async ({ page }) => {
    await simularIA(page, IA_LINK_GOLPE)
    await simularGoogle(page, 'falha')
    await page.goto('/')
    const laudo = await examinarExemplo(page, 'Link', 'Imita banco')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await expect(laudo.locator('.lista-google')).toHaveCount(0)
  })

  test('texto que não é link mostra erro amigável', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('tab', { name: /Link/ }).click()
    await page.getByLabel('Link recebido').fill('isso não é um link')
    await page.getByRole('button', { name: /^Examinar/ }).click()
    await expect(page.getByRole('alert')).toContainText('Link inválido')
  })

  test('Enter no campo de link examina', async ({ page }) => {
    await simularIA(page, IA_LINK_OK)
    await page.goto('/')
    await page.getByRole('tab', { name: /Link/ }).click()
    await page.getByLabel('Link recebido').fill('https://www.correios.com.br')
    await page.getByLabel('Link recebido').press('Enter')
    await expect(page.locator('.laudo')).toBeVisible({ timeout: 20_000 })
  })
})
