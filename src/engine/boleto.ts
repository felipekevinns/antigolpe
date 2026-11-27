/**
 * Conferência de boleto pela linha digitável (padrão FEBRABAN).
 * Boletos adulterados por golpistas costumam ter dígitos verificadores errados;
 * a linha também revela o banco emissor, o valor e o vencimento.
 */

export interface BoletoInfo {
  linha: string
  tipo: 'bancario' | 'arrecadacao'
  /** Os dígitos verificadores conferem? */
  valido: boolean
  banco?: { codigo: string; nome: string }
  /** Para contas de consumo/tributos: o segmento (energia, telefone…). */
  segmento?: string
  valor?: number
  /** Data de vencimento em ISO (AAAA-MM-DD), quando informada. */
  vencimento?: string
}

const BANCOS: Record<string, string> = {
  '001': 'Banco do Brasil',
  '033': 'Santander',
  '041': 'Banrisul',
  '070': 'BRB',
  '077': 'Banco Inter',
  '104': 'Caixa Econômica Federal',
  '197': 'Stone',
  '208': 'BTG Pactual',
  '212': 'Banco Original',
  '237': 'Bradesco',
  '260': 'Nubank',
  '290': 'PagBank (PagSeguro)',
  '323': 'Mercado Pago',
  '336': 'C6 Bank',
  '341': 'Itaú',
  '380': 'PicPay',
  '403': 'Cora',
  '422': 'Safra',
  '536': 'Neon',
  '748': 'Sicredi',
  '756': 'Sicoob',
}

const SEGMENTOS: Record<string, string> = {
  '1': 'Prefeitura',
  '2': 'Saneamento (água e esgoto)',
  '3': 'Energia elétrica e gás',
  '4': 'Telecomunicações',
  '5': 'Órgão do governo',
  '6': 'Carnês e outros',
  '7': 'Multa de trânsito',
  '9': 'Uso exclusivo do banco',
}

export function modulo10(numero: string): number {
  let soma = 0
  let peso = 2
  for (let i = numero.length - 1; i >= 0; i--) {
    const p = Number(numero[i]) * peso
    soma += p > 9 ? Math.floor(p / 10) + (p % 10) : p
    peso = peso === 2 ? 1 : 2
  }
  return (10 - (soma % 10)) % 10
}

function somaModulo11(numero: string): number {
  let soma = 0
  let peso = 2
  for (let i = numero.length - 1; i >= 0; i--) {
    soma += Number(numero[i]) * peso
    peso = peso === 9 ? 2 : peso + 1
  }
  return soma % 11
}

/** DV geral do código de barras bancário. */
export function modulo11Bancario(numero: string): number {
  const dv = 11 - somaModulo11(numero)
  return dv === 0 || dv === 10 || dv === 11 ? 1 : dv
}

/** DV de arrecadação (contas de consumo e tributos). */
export function modulo11Arrecadacao(numero: string): number {
  const resto = somaModulo11(numero)
  return resto <= 1 ? 0 : 11 - resto
}

function dataPorFator(fator: number): string | undefined {
  if (!fator) return undefined
  // O fator de vencimento recomeçou em 1000 em 22/02/2025. Fatores altos ainda são do ciclo antigo (base 07/10/1997).
  const base = fator >= 9000 ? Date.UTC(1997, 9, 7) : Date.UTC(2025, 1, 22) - 1000 * 86_400_000
  return new Date(base + fator * 86_400_000).toISOString().slice(0, 10)
}

function lerBancario(d: string): BoletoInfo {
  const campos = [
    [d.slice(0, 9), d[9]],
    [d.slice(10, 20), d[20]],
    [d.slice(21, 31), d[31]],
  ]
  const camposOk = campos.every(([numero, dv]) => modulo10(numero) === Number(dv))
  const codigoBarras = d.slice(0, 4) + d[32] + d.slice(33, 47) + d.slice(4, 9) + d.slice(10, 20) + d.slice(21, 31)
  const semDv = codigoBarras.slice(0, 4) + codigoBarras.slice(5)
  const dvGeralOk = modulo11Bancario(semDv) === Number(d[32])
  const codigoBanco = d.slice(0, 3)
  const valor = Number(d.slice(37, 47)) / 100
  return {
    linha: d,
    tipo: 'bancario',
    valido: camposOk && dvGeralOk,
    banco: { codigo: codigoBanco, nome: BANCOS[codigoBanco] ?? `Banco de código ${codigoBanco}` },
    valor: valor || undefined,
    vencimento: dataPorFator(Number(d.slice(33, 37))),
  }
}

function lerArrecadacao(d: string): BoletoInfo {
  const usaMod10 = d[2] === '6' || d[2] === '7'
  const blocos = [0, 1, 2, 3].map((i) => d.slice(i * 12, i * 12 + 12))
  const valido = blocos.every((b) => {
    const numero = b.slice(0, 11)
    const dv = usaMod10 ? modulo10(numero) : modulo11Arrecadacao(numero)
    return dv === Number(b[11])
  })
  const codigoBarras = blocos.map((b) => b.slice(0, 11)).join('')
  const valorEfetivo = d[2] === '6' || d[2] === '8'
  const valor = valorEfetivo ? Number(codigoBarras.slice(4, 15)) / 100 : undefined
  return {
    linha: d,
    tipo: 'arrecadacao',
    valido,
    segmento: SEGMENTOS[d[1]] ?? 'Outro',
    valor: valor || undefined,
  }
}

/** Lê uma linha digitável (47 dígitos bancário, 48 arrecadação). */
export function lerBoleto(linhaBruta: string): BoletoInfo | null {
  const d = linhaBruta.replace(/\D/g, '')
  if (d.length === 47 && d[0] !== '8') return lerBancario(d)
  if (d.length === 48 && d[0] === '8') return lerArrecadacao(d)
  return null
}

/** Procura linhas digitáveis de boleto dentro de um texto. */
export function encontrarBoletos(texto: string): BoletoInfo[] {
  const achados: BoletoInfo[] = []
  for (const m of texto.matchAll(/\d[\d.\s-]{44,64}\d/g)) {
    const boleto = lerBoleto(m[0])
    if (boleto) achados.push(boleto)
  }
  return achados
}
