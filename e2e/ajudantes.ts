import { test as base, expect, type Page } from '@playwright/test'

export interface RespostaIA {
  nivel: 'baixo' | 'medio' | 'alto' | 'critico'
  pontuacao: number
  resumo: string
  tipoGolpe: string
  sinais: { titulo: string; descricao: string; gravidade: 'baixa' | 'media' | 'alta'; trecho?: string }[]
  recomendacoes: string[]
}

export const IA_GOLPE: RespostaIA = {
  nivel: 'critico',
  pontuacao: 96,
  resumo: 'Golpe do falso parente: alguém finge ser da família com número novo para pedir Pix.',
  tipoGolpe: 'Falso parente',
  sinais: [
    { titulo: 'Diz que trocou de número', descricao: 'Clássico do golpe do falso parente.', gravidade: 'alta', trecho: 'Troquei de número' },
    { titulo: 'Pede Pix com urgência', descricao: 'Pressa para pagar sem confirmar.', gravidade: 'alta' },
  ],
  recomendacoes: ['Ligue para o número antigo da pessoa.', 'Não faça o Pix antes de confirmar.'],
}

export const IA_NORMAL: RespostaIA = {
  nivel: 'baixo',
  pontuacao: 3,
  resumo: 'Mensagem comum, sem sinais de golpe.',
  tipoGolpe: 'Nenhum',
  sinais: [],
  recomendacoes: ['Continue atento a pedidos de dinheiro ou códigos.'],
}

/** Faz a IA (Firebase AI Logic / Gemini) responder com o conteúdo dado — ou falhar. */
export async function simularIA(page: Page, resposta: RespostaIA | 'falha') {
  await page.route('**/firebasevertexai.googleapis.com/**', (route) => {
    if (resposta === 'falha') return route.fulfill({ status: 503, json: { error: { code: 503, message: 'indisponível' } } })
    return route.fulfill({
      json: {
        candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(resposta) }] }, finishReason: 'STOP', index: 0 }],
      },
    })
  })
}

/** Faz o Google Safe Browsing responder "limpo", "encontrado" ou falhar. */
export async function simularGoogle(page: Page, estado: 'limpo' | 'encontrado' | 'falha') {
  await page.route('**/safebrowsing.googleapis.com/**', (route) => {
    if (estado === 'falha') return route.abort('failed')
    if (estado === 'limpo') return route.fulfill({ json: {} })
    const corpo = route.request().postDataJSON() as { threatInfo: { threatEntries: { url: string }[] } }
    return route.fulfill({
      json: {
        matches: [
          {
            threatType: 'SOCIAL_ENGINEERING',
            platformType: 'ANY_PLATFORM',
            threatEntryType: 'URL',
            threat: { url: corpo.threatInfo.threatEntries[0].url },
          },
        ],
      },
    })
  })
}

/**
 * Teste base: bloqueia qualquer chamada real ao Google (nada gasta cota),
 * responde "limpo" no Safe Browsing por padrão, desativa o compartilhamento
 * nativo (abriria uma janela do sistema) e falha se a página tiver erro de JavaScript.
 */
export const test = base.extend<{ errosDaPagina: string[] }>({
  errosDaPagina: [
    async ({ page }, use) => {
      const erros: string[] = []
      page.on('pageerror', (e) => erros.push(e.message))
      await page.route(/googleapis\.com/, (route) => route.abort('blockedbyclient'))
      await simularGoogle(page, 'limpo')
      await page.addInitScript(() => {
        Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true })
      })
      await use(erros)
      expect(erros, 'erros de JavaScript na página').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** Clica num botão de exemplo e manda examinar. */
export async function examinarExemplo(page: Page, aba: 'Mensagem' | 'Link', exemplo: string) {
  await page.getByRole('tab', { name: new RegExp(aba) }).click()
  await page.getByRole('button', { name: exemplo, exact: true }).click()
  await page.getByRole('button', { name: /^Examinar/ }).click()
  const laudo = page.locator('.laudo')
  await expect(laudo).toBeVisible({ timeout: 20_000 })
  return laudo
}

/** Confere que a página não tem rolagem horizontal. */
export async function semRolagemLateral(page: Page) {
  const { largura, tela } = await page.evaluate(() => ({
    largura: document.documentElement.scrollWidth,
    tela: document.documentElement.clientWidth,
  }))
  expect(largura, 'a página está mais larga que a tela').toBeLessThanOrEqual(tela)
}
