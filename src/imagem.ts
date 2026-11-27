export interface ImagemPreparada {
  base64: string
  mimeType: string
  previewUrl: string
  nome: string
}

const LADO_MAXIMO = 1600
const TAMANHO_MAXIMO_ORIGINAL = 15 * 1024 * 1024

/** Reduz o print (se for grande) e converte para JPEG em base64 — envio mais rápido no celular. */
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
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Não foi possível processar a imagem neste navegador.')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, largura, altura)
  ctx.drawImage(bitmap, 0, 0, largura, altura)
  bitmap.close()

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86)
  return {
    base64: dataUrl.slice(dataUrl.indexOf(',') + 1),
    mimeType: 'image/jpeg',
    previewUrl: dataUrl,
    nome: arquivo.name || 'print colado',
  }
}
