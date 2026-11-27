// Gera os ícones do app (PWA) a partir de um desenho em HTML. Uso: node scripts/gerar-icones.mjs
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const fonte = readFileSync('node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2').toString('base64')

const html = (tamanho, margem) => `<!doctype html><html><head><style>
@font-face { font-family: S; src: url(data:font/woff2;base64,${fonte}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; width: ${tamanho}px; height: ${tamanho}px; }
body { background: #16130f; display: grid; place-items: center; }
.g { position: relative; font-family: S; font-weight: 800; color: #f1ede4; font-size: ${tamanho * (1 - margem) * 0.78}px; line-height: 1; letter-spacing: -0.04em; transform: translateY(-2%); }
.g::after { content: ''; position: absolute; left: -12%; right: -12%; top: 50%; height: ${tamanho * 0.075}px; background: #d0281c; border-radius: ${tamanho * 0.03}px; transform: rotate(-14deg); }
</style></head><body><div class="g">G</div></body></html>`

const alvos = [
  ['public/icons/icone-192.png', 192, 0.12],
  ['public/icons/icone-512.png', 512, 0.12],
  ['public/icons/icone-maskable-512.png', 512, 0.3],
  ['public/icons/apple-touch-icon.png', 180, 0.14],
]

const b = await chromium.launch()
for (const [arquivo, tamanho, margem] of alvos) {
  const p = await b.newPage({ viewport: { width: tamanho, height: tamanho } })
  await p.setContent(html(tamanho, margem))
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: arquivo })
  await p.close()
  console.log('gerado', arquivo)
}
await b.close()
