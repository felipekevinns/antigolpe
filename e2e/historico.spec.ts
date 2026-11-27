import { examinarExemplo, expect, IA_GOLPE, IA_NORMAL, semRolagemLateral, simularIA, test } from './ajudantes'

test.describe('Histórico', () => {
  test('análises aparecem no histórico e abrem o laudo salvo', async ({ page }) => {
    await simularIA(page, IA_GOLPE)
    await page.goto('/')
    await examinarExemplo(page, 'Mensagem', 'Falso parente')

    await page.getByRole('link', { name: /Histórico/ }).click()
    await expect(page.getByText('1 análise · 1 com risco alto ou crítico')).toBeVisible()
    const registro = page.locator('a.registro')
    await expect(registro).toHaveCount(1)
    await expect(registro).toContainText('Golpe 96')

    await registro.click()
    // A página Analisar continua montada (escondida) para não perder o texto digitado,
    // então procuramos só o laudo visível.
    const laudo = page.getByRole('article')
    await expect(laudo).toHaveAttribute('data-nivel', 'critico')
    await expect(laudo.locator('mark.destaque').first()).toBeVisible()
  })

  test('histórico sobrevive a recarregar a página', async ({ page }) => {
    await simularIA(page, IA_NORMAL)
    await page.goto('/')
    await examinarExemplo(page, 'Mensagem', 'Mensagem normal')
    await page.reload()
    await page.getByRole('link', { name: /Histórico/ }).click()
    await expect(page.locator('a.registro')).toHaveCount(1)
  })

  test('apagar um laudo pede confirmação (dois toques)', async ({ page }) => {
    await simularIA(page, IA_GOLPE)
    await page.goto('/')
    await examinarExemplo(page, 'Mensagem', 'Falso parente')
    await page.getByRole('link', { name: /Histórico/ }).click()
    await page.locator('a.registro').click()

    const apagar = page.getByRole('button', { name: 'Apagar este laudo' })
    await apagar.click()
    await expect(page.getByRole('button', { name: 'Toque de novo para apagar' })).toBeVisible()
    await page.getByRole('button', { name: 'Toque de novo para apagar' }).click()
    await expect(page.getByText('Nenhuma análise ainda')).toBeVisible()
  })

  test('"Apagar tudo" limpa o histórico', async ({ page }) => {
    await simularIA(page, IA_GOLPE)
    await page.goto('/')
    await examinarExemplo(page, 'Mensagem', 'Falso parente')
    await page.getByRole('button', { name: 'Nova análise' }).click()
    await examinarExemplo(page, 'Mensagem', 'Falso banco')
    await page.getByRole('link', { name: /Histórico/ }).click()
    await expect(page.locator('a.registro')).toHaveCount(2)

    await page.getByRole('button', { name: 'Apagar tudo' }).click()
    await page.getByRole('button', { name: 'Toque de novo para apagar' }).click()
    await expect(page.getByText('Nenhuma análise ainda')).toBeVisible()
  })

  test('mensagem muito longa não estoura a largura da tela', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const longo = 'Oi mãe, tudo bem? Troquei de número, salva esse aqui. '.repeat(10) + 'https://link-muito-longo-sem-espacos.exemplo.xyz/caminho/comprido'
      const item = {
        id: 'x',
        numero: 1,
        data: Date.now(),
        conteudo: longo,
        resultado: { nivel: 'critico', pontuacao: 95, resumo: 'x', sinais: [], recomendacoes: [], origem: 'ia', tipoEntrada: 'texto' },
      }
      localStorage.setItem('antigolpe:historico', JSON.stringify([item]))
    })
    await page.goto('/#/historico')
    await page.reload()
    await expect(page.locator('a.registro')).toHaveCount(1)
    await semRolagemLateral(page)
  })

  test('laudo inexistente mostra aviso', async ({ page }) => {
    await page.goto('/#/historico/nao-existe')
    await expect(page.getByText('Laudo não encontrado')).toBeVisible()
  })
})
