import { analisarHomografo } from './homografo'
import type { Signal } from './types'

/** Marcas frequentemente imitadas em golpes no Brasil e seus domínios oficiais. */
export const MARCAS: Record<string, string[]> = {
  itau: ['itau.com.br'],
  bradesco: ['bradesco.com.br'],
  santander: ['santander.com.br'],
  caixa: ['caixa.gov.br'],
  bancodobrasil: ['bb.com.br'],
  nubank: ['nubank.com.br'],
  bancointer: ['bancointer.com.br', 'inter.co'],
  picpay: ['picpay.com'],
  mercadopago: ['mercadopago.com.br'],
  mercadolivre: ['mercadolivre.com.br'],
  correios: ['correios.com.br'],
  receitafederal: ['gov.br'],
  govbr: ['gov.br'],
  serasa: ['serasa.com.br'],
  detran: ['gov.br'],
  inss: ['gov.br'],
  shopee: ['shopee.com.br'],
  amazon: ['amazon.com.br', 'amazon.com'],
  magalu: ['magazineluiza.com.br', 'magalu.com'],
  netflix: ['netflix.com'],
  whatsapp: ['whatsapp.com'],
  instagram: ['instagram.com'],
  facebook: ['facebook.com'],
  paypal: ['paypal.com'],
  ifood: ['ifood.com.br'],
  sabesp: ['sabesp.com.br'],
  cemig: ['cemig.com.br'],
  copel: ['copel.com'],
  cpfl: ['cpfl.com.br'],
  americanas: ['americanas.com.br'],
  casasbahia: ['casasbahia.com.br'],
  kabum: ['kabum.com.br'],
  shein: ['shein.com', 'shein.com.br'],
  aliexpress: ['aliexpress.com'],
}

/**
 * Marcas de nome curto ou comum ("vivo", "tim"): só contam quando aparecem como
 * parte separada do endereço (vivo-fatura.xyz), para não acusar "aovivo.com.br".
 */
export const MARCAS_ROTULO: Record<string, string[]> = {
  vivo: ['vivo.com.br'],
  claro: ['claro.com.br'],
  tim: ['tim.com.br'],
  uber: ['uber.com'],
  enel: ['enel.com.br'],
  inter: ['bancointer.com.br', 'inter.co'],
}

const ENCURTADORES = [
  'bit.ly', 'tinyurl.com', 'cutt.ly', 'encurtador.com.br', 'is.gd', 'rb.gy',
  't.co', 'ow.ly', 'shorturl.at', 'tiny.cc', 'abre.ai', 'l1nk.dev', 'grabify.link',
  'goo.gl', 'u.to', 'v.gd', 's.id', 'short.gy',
]

const TLDS_SUSPEITOS = [
  'xyz', 'top', 'click', 'online', 'site', 'shop', 'live', 'icu', 'buzz', 'info',
  'tk', 'ml', 'ga', 'cf', 'gq', 'cc', 'vip', 'work', 'rest', 'monster', 'cyou', 'sbs',
]

const PALAVRAS_ISCA = [
  'login', 'seguro', 'segura', 'verifica', 'atualiza', 'atualizacao', 'desbloqueio',
  'bloqueio', 'resgate', 'premio', 'taxa', 'rastreio', 'regulariza', 'cadastro',
  'confirma', 'token', 'suporte', 'acesso',
]

/** Troca caracteres usados para disfarçar nomes de marcas (1tau → itau). */
function desfazerDisfarce(s: string): string {
  return s
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
}

function distancia(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
  }
  return dp[a.length][b.length]
}

function ehDominioOficial(host: string, oficiais: string[]): boolean {
  return oficiais.some((d) => host === d || host.endsWith('.' + d))
}

/** Converte texto em URL; aceita endereços sem "http". Retorna null se inválido. */
export function parseUrl(entrada: string): URL | null {
  const t = entrada.trim()
  if (!t || /\s/.test(t)) return null
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : 'http://' + t)
    if (!url.hostname.includes('.')) return null
    return url
  } catch {
    return null
  }
}

/** Analisa um único link e devolve os sinais de risco encontrados. */
export function analisarUrl(entrada: string): Signal[] {
  const url = parseUrl(entrada)
  if (!url) return []

  const sinais: Signal[] = []
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  // Versão "visual" do domínio: letras de outros alfabetos trocadas pelas que imitam.
  const homografo = analisarHomografo(host)
  const hostVisual = homografo.esqueleto
  const completo = (hostVisual + url.pathname + url.search).toLowerCase()
  const partes = host.split('.')
  const tld = partes[partes.length - 1]

  if (ENCURTADORES.some((e) => host === e || host.endsWith('.' + e))) {
    sinais.push({
      id: 'url-encurtador',
      titulo: 'Link encurtado',
      descricao: `O endereço usa um encurtador (${host}), que esconde o site real de destino.`,
      peso: 20,
    })
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    sinais.push({
      id: 'url-ip',
      titulo: 'Link aponta para um número IP',
      descricao: 'Sites legítimos usam nomes (ex.: banco.com.br), não números. Isso é típico de páginas falsas.',
      peso: 35,
    })
  }

  if (homografo.estrangeiras.length > 0) {
    const copiaDe = [...Object.values(MARCAS), ...Object.values(MARCAS_ROTULO)]
      .flat()
      .find((d) => hostVisual === d || hostVisual.endsWith('.' + d))
    const exemplos = homografo.estrangeiras
      .slice(0, 3)
      .map((l) => (l.imita ? `"${l.letra}" (${l.alfabeto}, imita "${l.imita}")` : `"${l.letra}" (${l.alfabeto})`))
      .join(', ')
    sinais.push({
      id: 'url-homografo',
      titulo: copiaDe ? `Cópia disfarçada de ${copiaDe}` : 'Letras de outro alfabeto no endereço',
      descricao: copiaDe
        ? `Na tela parece ${copiaDe}, mas é outro site: tem letras de outro alfabeto, idênticas às nossas — ${exemplos}.`
        : `O endereço usa letras de outro alfabeto que parecem as nossas — ${exemplos}. É um truque para enganar visualmente.`,
      peso: copiaDe ? 75 : 45,
    })
  } else if (homografo.soAcentos) {
    sinais.push({
      id: 'url-acentos',
      titulo: 'Domínio com acentos',
      descricao: 'O endereço tem letras acentuadas. Pode ser legítimo, mas confira se é exatamente o site que você conhece.',
      peso: 10,
    })
  }

  if (url.username || entrada.includes('@')) {
    sinais.push({
      id: 'url-arroba',
      titulo: 'Link com "@" no endereço',
      descricao: 'Tudo antes do "@" é ignorado pelo navegador — é um truque para mostrar um nome confiável e levar a outro site.',
      peso: 30,
    })
  }

  if (TLDS_SUSPEITOS.includes(tld)) {
    sinais.push({
      id: 'url-tld',
      titulo: `Terminação ".${tld}" incomum`,
      descricao: `Domínios terminados em ".${tld}" são baratos e muito usados em golpes. Bancos e órgãos brasileiros usam ".com.br" ou ".gov.br".`,
      peso: 20,
    })
  }

  // Imitação de marca: nome da marca (ou parecido) no endereço, mas fora do domínio oficial.
  const hostLimpo = desfazerDisfarce(hostVisual.replace(/-/g, ''))
  const rotulos = hostVisual.split(/[.-]/).map(desfazerDisfarce)
  const imitada =
    Object.entries(MARCAS).find(([marca, oficiais]) => {
      if (ehDominioOficial(host, oficiais)) return false
      const contem = hostLimpo.includes(marca)
      const parecido =
        marca.length >= 5 && rotulos.some((r) => r !== marca && Math.abs(r.length - marca.length) <= 1 && distancia(r, marca) === 1)
      return contem || parecido
    }) ??
    Object.entries(MARCAS_ROTULO).find(([marca, oficiais]) => !ehDominioOficial(host, oficiais) && rotulos.includes(marca))
  if (imitada) {
    const [marca, oficiais] = imitada
    sinais.push({
      id: 'url-imitacao-marca',
      titulo: `Imita o nome "${marca}"`,
      descricao: `O endereço lembra "${marca}", mas não é o site oficial (${oficiais.join(' ou ')}).`,
      peso: 45,
    })
  }

  const iscas = PALAVRAS_ISCA.filter((p) => completo.includes(p))
  if (iscas.length > 0) {
    sinais.push({
      id: 'url-palavras-isca',
      titulo: 'Palavras de isca no link',
      descricao: `O endereço contém termos como "${iscas.slice(0, 3).join('", "')}", comuns em páginas que roubam dados.`,
      peso: 10,
    })
  }

  if ((hostVisual.match(/-/g) ?? []).length >= 2 || partes.length >= 5) {
    sinais.push({
      id: 'url-estrutura',
      titulo: 'Endereço com estrutura estranha',
      descricao: 'Muitos hífens ou subdomínios são usados para montar endereços que parecem oficiais.',
      peso: 10,
    })
  }

  if (url.protocol === 'http:' && /^http:\/\//i.test(entrada.trim())) {
    sinais.push({
      id: 'url-sem-https',
      titulo: 'Conexão não segura (http)',
      descricao: 'O link não usa "https". Nunca digite senhas ou dados em sites assim.',
      peso: 10,
    })
  }

  return sinais
}

const SUFIXOS_DUPLOS = ['com.br', 'gov.br', 'org.br', 'net.br', 'edu.br', 'art.br', 'blog.br', 'co.uk', 'com.ar', 'com.pt']

export interface LetraDominio {
  letra: string
  alfabeto?: string
  imita?: string
}

export interface UrlDissecada {
  protocolo: string
  /** Parte antes do domínio real (subdomínios) — é aqui que golpistas colocam nomes de marcas. */
  antes: string
  /** O domínio que realmente controla o site, como a pessoa vê (com as letras reais). */
  dominio: string
  /** Caminho, busca etc. */
  depois: string
  /** Texto antes de um "@" (ignorado pelo navegador). */
  disfarce: string
  /** Quando há letras de outros alfabetos: o domínio letra a letra e como o computador o lê. */
  homografo?: { letras: LetraDominio[]; computador: string }
}

/** Separa o link em partes para mostrar ao usuário qual é o site de verdade. */
export function dissecarUrl(entrada: string): UrlDissecada | null {
  const url = parseUrl(entrada)
  if (!url) return null
  const host = url.hostname.toLowerCase()
  const analise = analisarHomografo(host)
  const visto = analise.unicode
  const partes = visto.split('.')
  const partesComputador = host.split('.')
  const duplo = SUFIXOS_DUPLOS.some((s) => visto === s || visto.endsWith('.' + s))
  const qtd = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ? 4 : duplo ? 3 : 2
  const dominio = partes.slice(-qtd).join('.')
  const antes = partes.length > qtd ? partes.slice(0, -qtd).join('.') + '.' : ''
  const resto = url.pathname + url.search + url.hash
  const disfarce = url.username ? decodeURIComponent(url.username) + (url.password ? ':' + url.password : '') + '@' : ''

  let homografo: UrlDissecada['homografo']
  if (analise.estrangeiras.length > 0) {
    const porIndice = new Map(analise.estrangeiras.map((l) => [l.indice, l]))
    const inicio = [...visto].length - [...dominio].length
    homografo = {
      letras: [...dominio].map((letra, i) => {
        const e = porIndice.get(inicio + i)
        return e ? { letra, alfabeto: e.alfabeto, imita: e.imita } : { letra }
      }),
      computador: partesComputador.slice(-qtd).join('.'),
    }
  }

  return {
    protocolo: url.protocol + '//',
    antes,
    dominio: dominio + (url.port ? ':' + url.port : ''),
    depois: resto === '/' ? '' : resto,
    disfarce,
    homografo,
  }
}
