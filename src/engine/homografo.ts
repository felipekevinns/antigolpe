/**
 * Detecção de ataque homógrafo: domínios escritos com letras de outros alfabetos
 * (cirílico, grego…) que são visualmente idênticas às nossas. Ex.: "іtau.com.br"
 * com "і" cirílico. O navegador converte esses domínios para "punycode" (xn--…).
 */

// ---- Punycode (RFC 3492): converte "xn--tau-ihd" de volta em "іtau" ----
const BASE = 36
const T_MIN = 1
const T_MAX = 26
const SKEW = 38
const DAMP = 700

function adaptar(delta: number, pontos: number, primeiro: boolean): number {
  delta = primeiro ? Math.floor(delta / DAMP) : delta >> 1
  delta += Math.floor(delta / pontos)
  let k = 0
  while (delta > ((BASE - T_MIN) * T_MAX) >> 1) {
    delta = Math.floor(delta / (BASE - T_MIN))
    k += BASE
  }
  return Math.floor(k + ((BASE - T_MIN + 1) * delta) / (delta + SKEW))
}

function digito(c: number): number {
  if (c >= 48 && c <= 57) return c - 22 // 0-9 → 26-35
  if (c >= 65 && c <= 90) return c - 65 // A-Z
  if (c >= 97 && c <= 122) return c - 97 // a-z
  return BASE
}

export function decodificarPunycode(entrada: string): string {
  const saida: number[] = []
  const ultimoHifen = entrada.lastIndexOf('-')
  const basicos = ultimoHifen < 0 ? 0 : ultimoHifen
  for (let j = 0; j < basicos; j++) saida.push(entrada.charCodeAt(j))

  let n = 128
  let bias = 72
  let i = 0
  for (let pos = basicos > 0 ? basicos + 1 : 0; pos < entrada.length; ) {
    const antigoI = i
    let w = 1
    for (let k = BASE; ; k += BASE) {
      if (pos >= entrada.length) throw new Error('punycode inválido')
      const d = digito(entrada.charCodeAt(pos++))
      if (d >= BASE) throw new Error('punycode inválido')
      i += d * w
      const t = k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias
      if (d < t) break
      w *= BASE - t
    }
    const tamanho = saida.length + 1
    bias = adaptar(i - antigoI, tamanho, antigoI === 0)
    n += Math.floor(i / tamanho)
    i %= tamanho
    saida.splice(i++, 0, n)
  }
  return String.fromCodePoint(...saida)
}

/** Converte um domínio em punycode para a forma como o usuário vê (com as letras reais). */
export function hostParaUnicode(host: string): string {
  return host
    .split('.')
    .map((rotulo) => {
      if (!rotulo.startsWith('xn--')) return rotulo
      try {
        return decodificarPunycode(rotulo.slice(4))
      } catch {
        return rotulo
      }
    })
    .join('.')
}

// ---- Letras "sósias" de outros alfabetos ----
const SOSIAS: Record<string, string> = {
  // Cirílico
  а: 'a', в: 'b', е: 'e', ё: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x',
  і: 'i', ї: 'i', ј: 'j', ѕ: 's', ԁ: 'd', һ: 'h', ӏ: 'l', ԛ: 'q', ԝ: 'w', ь: 'b', п: 'n', г: 'r', ɡ: 'g',
  // Grego
  α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x', ϲ: 'c', ϳ: 'j',
  // Armênio e outros comuns
  օ: 'o', ս: 'u', ո: 'n', ց: 'g', հ: 'h', ɑ: 'a', ı: 'i', ɩ: 'i', ʟ: 'l',
}

function alfabeto(ch: string): string | null {
  const c = ch.codePointAt(0) ?? 0
  if (c < 0x80) return null
  if (c >= 0x0400 && c <= 0x052f) return 'cirílico'
  if (c >= 0x0370 && c <= 0x03ff) return 'grego'
  if (c >= 0x0530 && c <= 0x058f) return 'armênio'
  if (c >= 0x0250 && c <= 0x02af) return 'fonético'
  if (/\p{Script=Latin}/u.test(ch)) return null // letras latinas com acento (ç, ã, é) são do nosso alfabeto
  return 'estrangeiro'
}

export interface LetraEstrangeira {
  indice: number
  letra: string
  alfabeto: string
  /** Letra latina que ela imita, se for uma "sósia" conhecida. */
  imita?: string
}

export interface AnaliseHomografo {
  /** Domínio como aparece para a pessoa (com as letras reais). */
  unicode: string
  /** Versão "visual" — sósias trocadas pelas letras que imitam. */
  esqueleto: string
  estrangeiras: LetraEstrangeira[]
  /** Tem acentos latinos (ex.: "pão.com.br"), mas nenhuma letra estrangeira. */
  soAcentos: boolean
}

export function analisarHomografo(hostPunycode: string): AnaliseHomografo {
  const unicode = hostParaUnicode(hostPunycode.toLowerCase())
  const letras = [...unicode]
  const estrangeiras: LetraEstrangeira[] = []
  let esqueleto = ''
  letras.forEach((ch, indice) => {
    const a = alfabeto(ch)
    if (a) estrangeiras.push({ indice, letra: ch, alfabeto: a, imita: SOSIAS[ch] })
    esqueleto += SOSIAS[ch] ?? ch
  })
  esqueleto = esqueleto.normalize('NFD').replace(/[̀-ͯ]/g, '')
  const soAcentos = estrangeiras.length === 0 && /[^\p{ASCII}]/u.test(unicode)
  return { unicode, esqueleto, estrangeiras, soAcentos }
}
