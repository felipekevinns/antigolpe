// Tira capturas de tela da interface para revisão visual.
// Uso: node scripts/capturas.mjs [pasta-de-saida] [url]
import { chromium } from '@playwright/test'

const saida = process.argv[2] ?? 'capturas'
const base = process.argv[3] ?? 'http://localhost:5173'

const browser = await chromium.launch()

async function sessao(nome, viewport, mobile) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'pt-BR' })
  const page = await ctx.newPage()
  page.on('console', (m) => m.type() === 'error' && console.log(`[${nome}] console:`, m.text()))
  page.on('pageerror', (e) => console.log(`[${nome}] erro:`, e.message))
  return { ctx, page }
}

async function esperarLaudo(page) {
  await page.locator('.laudo').waitFor({ timeout: 40000 })
  await page.waitForTimeout(1800) // animações do carimbo/régua
}

// ---- Computador ----
{
  const { ctx, page } = await sessao('pc', { width: 1440, height: 900 }, false)
  await page.goto(base)
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${saida}/pc-1-inicio.png` })

  await page.getByRole('button', { name: 'Falso banco' }).click()
  await page.getByRole('button', { name: /Examinar mensagem/ }).click()
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${saida}/pc-2-examinando.png` })
  await esperarLaudo(page)
  await page.screenshot({ path: `${saida}/pc-3-laudo.png`, fullPage: true })

  await page.getByRole('tab', { name: /Link/ }).click()
  await page.getByRole('button', { name: 'Truque do @' }).click()
  await page.getByRole('button', { name: /Examinar link/ }).click()
  await esperarLaudo(page)
  await page.screenshot({ path: `${saida}/pc-4-link.png`, fullPage: true })

  await page.goto(base + '/#/dicas')
  await page.waitForTimeout(500)
  await page.locator('.golpe summary').first().click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${saida}/pc-5-dicas.png`, fullPage: true })

  await page.goto(base + '/#/historico')
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${saida}/pc-6-historico.png` })
  await ctx.close()
}

// ---- Celular ----
{
  const { ctx, page } = await sessao('cel', { width: 390, height: 844 }, true)
  await page.goto(base)
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${saida}/cel-1-inicio.png` })
  await page.screenshot({ path: `${saida}/cel-1b-inicio-inteiro.png`, fullPage: true })

  await page.getByRole('button', { name: 'Falso parente' }).click()
  await page.getByRole('button', { name: /Examinar mensagem/ }).click()
  await esperarLaudo(page)
  await page.screenshot({ path: `${saida}/cel-2-laudo.png`, fullPage: true })

  await page.getByRole('tab', { name: /Print/ }).evaluate((el) => el.scrollIntoView())
  await page.goto(base + '/#/historico')
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${saida}/cel-3-historico.png` })

  await page.goto(base + '/#/dicas')
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${saida}/cel-4-dicas.png`, fullPage: true })
  await ctx.close()
}

await browser.close()
console.log('capturas salvas em', saida)
