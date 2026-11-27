/** Minúsculas, sem acentos e com espaços colapsados — facilita casar padrões. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

const URL_REGEX =
  /\b((?:https?:\/\/|www\.)[^\s<>"']+|(?:[a-z0-9-]+\.)+(?:com|net|org|br|xyz|top|click|online|site|shop|live|icu|buzz|info|tk|ml|ga|cf|gq|cc|vip|work|rest|ly|gl|me|io|co|app|link)(?:\.[a-z]{2})?(?:\/[^\s<>"']*)?)/gi

/** Extrai URLs (com ou sem http) de um texto livre. */
export function extrairUrls(texto: string): string[] {
  // Remove e-mails (nome@dominio.com) para não confundi-los com links.
  const semEmails = texto.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, ' ')
  const encontrados = semEmails.match(URL_REGEX) ?? []
  const limpos = encontrados.map((u) => u.replace(/[.,;:!?)\]]+$/, ''))
  return [...new Set(limpos)]
}
