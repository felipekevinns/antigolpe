/** Minúsculas, sem acentos e com espaços colapsados — facilita casar padrões. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

// Aceita letras de qualquer alfabeto no domínio (golpes usam letras cirílicas/gregas parecidas com as nossas).
const URL_REGEX =
  /(?<![\p{L}\p{N}@.-])((?:https?:\/\/|www\.)[^\s<>"']+|(?:[\p{L}\p{N}-]+\.)+(?:com|net|org|br|xyz|top|click|online|site|shop|live|icu|buzz|info|tk|ml|ga|cf|gq|cc|vip|work|rest|ly|gl|me|io|co|app|link)(?:\.[a-z]{2})?(?![\p{L}\p{N}])(?:\/[^\s<>"']*)?)/giu

/** Extrai URLs (com ou sem http) de um texto livre. */
export function extrairUrls(texto: string): string[] {
  // Remove e-mails (nome@dominio.com) para não confundi-los com links.
  const semEmails = texto.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, ' ')
  const encontrados = semEmails.match(URL_REGEX) ?? []
  const limpos = encontrados.map((u) => u.replace(/[.,;:!?)\]]+$/, ''))
  return [...new Set(limpos)]
}
