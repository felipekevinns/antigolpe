import type jsQRTipo from 'jsqr'

type LeitorQr = typeof jsQRTipo

export interface ImagemPreparada {
  base64: string
  mimeType: string
  previewUrl: string
  nome: string
  /** Conteúdo de um QR Code encontrado na imagem (link, Pix copia e cola…). */
  qrCode?: string
}

const LADO_MAXIMO = 1600
const TAMANHO_MAXIMO_ORIGINAL = 15 * 1024 * 1024

/** Procura um QR Code na imagem. Tenta em dois tamanhos: QR pequeno em print grande às vezes só aparece reduzido. */
function lerQrCode(jsQR: LeitorQr, ctx: CanvasRenderingContext2D, largura: number, altura: number): string | undefined {
  const tentar = (l: number, a: number, origem: CanvasImageSource) => {
    const c = document.createElement('canvas')
    c.width = l
    c.height = a
    const cx = c.getContext('2d', { willReadFrequently: true })
    if (!cx) return undefined
    cx.drawImage(origem, 0, 0, l, a)
    return jsQR(cx.getImageData(0, 0, l, a).data, l, a, { inversionAttempts: 'attemptBoth' })?.data || undefined
  }
  try {
    const direto = jsQR(ctx.getImageData(0, 0, largura, altura).data, largura, altura, { inversionAttempts: 'attemptBoth' })
    if (direto?.data) return direto.data
    const escala = 800 / Math.max(largura, altura)
    if (escala < 1) return tentar(Math.round(largura * escala), Math.round(altura * escala), ctx.canvas)
  } catch {
    // Leitura de QR é um bônus: se falhar, a análise segue normalmente.
  }
  return undefined
}

/** Reduz o print (se for grande), lê QR Codes e converte para JPEG em base64 — envio mais rápido no celular. */
export async function prepararImagem(arquivo: File): Promise<ImagemPreparada> {
  if (!arquivo.type.startsWith('image/')) {
    throw new Error('Envie uma imagem (print da tela) em PNG, JPG ou WEBP.')
  }
  if (arquivo.size > TAMANHO_MAXIMO_ORIGINAL) {
    throw new Error('Imagem muito grande. Envie um print de até 15 MB.')
  }

  const bitmap = await createImageBitmap(arquivo)
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height))
  const largura = Math.round(bitmap.width * escala)
  const altura = Math.round(bitmap.height * escala)

  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Não foi possível processar a imagem neste navegador.')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, largura, altura)
  ctx.drawImage(bitmap, 0, 0, largura, altura)
  bitmap.close()

  // O leitor de QR só é baixado quando alguém envia um print (deixa a abertura do site mais leve).
  const leitor = await import('jsqr').then((m) => m.default).catch(() => null)
  const qrCode = leitor ? lerQrCode(leitor, ctx, largura, altura) : undefined
  const dataUrl = canvas.toDataURL('image/jpeg', 0.86)
  return {
    base64: dataUrl.slice(dataUrl.indexOf(',') + 1),
    mimeType: 'image/jpeg',
    previewUrl: dataUrl,
    nome: arquivo.name || 'print colado',
    qrCode,
  }
}
