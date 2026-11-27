/**
 * Leitura do "Pix copia e cola" (BR Code, padrão EMV do Banco Central).
 * O código carrega o nome de quem recebe, a cidade, o valor e a chave —
 * dá para mostrar para onde o dinheiro vai de verdade, sem pagar nada.
 */

export type TipoChave = 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria' | 'desconhecida'

export interface PixInfo {
  codigo: string
  /** A "assinatura" (CRC) do código confere? Se não, foi alterado ou copiado errado. */
  valido: boolean
  recebedor?: string
  cidade?: string
  valor?: number
  chave?: string
  tipoChave?: TipoChave
  /** Pix dinâmico (cobrança gerada por um sistema): o recebedor final é definido pelo banco. */
  dinamico: boolean
  descricao?: string
}

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), usado pelo BR Code. */
export function crc16(texto: string): string {
  let crc = 0xffff
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function lerCampos(dados: string): Map<string, string> {
  const campos = new Map<string, string>()
  let i = 0
  while (i + 4 <= dados.length) {
    const id = dados.slice(i, i + 2)
    const tamanho = Number(dados.slice(i + 2, i + 4))
    if (!/^\d{2}$/.test(id) || Number.isNaN(tamanho)) break
    campos.set(id, dados.slice(i + 4, i + 4 + tamanho))
    i += 4 + tamanho
  }
  return campos
}

export function cpfValido(cpf: string): boolean {
  const d = cpf.replace(/\D/g, '')
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  const dv = (n: number) => {
    let soma = 0
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i)
    const r = (soma * 10) % 11
    return r === 10 ? 0 : r
  }
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10])
}

export function tipoDaChave(chave: string): TipoChave {
  const c = chave.trim()
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return 'email'
  if (/^\+55\d{10,11}$/.test(c)) return 'telefone'
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return 'aleatoria'
  if (/^\d{11}$/.test(c) && cpfValido(c)) return 'cpf'
  if (/^\d{14}$/.test(c)) return 'cnpj'
  return 'desconhecida'
}

const QUEBRAS = /[\r\n]+/g

/** Lê um código Pix copia e cola. Retorna null se não for um BR Code. */
export function lerPix(codigoBruto: string): PixInfo | null {
  // Só remove quebras de linha: espaços fazem parte de campos como o nome do recebedor.
  const codigo = codigoBruto.replace(QUEBRAS, '').trim()
  if (!codigo.startsWith('000201')) return null
  const campos = lerCampos(codigo)
  if (!campos.has('59') && !campos.has('26')) return null

  const crcInformado = campos.get('63')
  const fimCrc = codigo.lastIndexOf('6304')
  const valido = Boolean(crcInformado && fimCrc >= 0 && crc16(codigo.slice(0, fimCrc + 4)) === crcInformado.toUpperCase())

  // A conta do recebedor fica em um dos campos 26 a 51, identificada por "br.gov.bcb.pix".
  let conta: Map<string, string> | undefined
  for (let id = 26; id <= 51; id++) {
    const valor = campos.get(String(id))
    if (valor && /br\.gov\.bcb\.pix/i.test(valor)) {
      conta = lerCampos(valor)
      break
    }
  }

  const chave = conta?.get('01')
  const valor = campos.get('54')
  return {
    codigo,
    valido,
    recebedor: campos.get('59')?.trim() || undefined,
    cidade: campos.get('60')?.trim() || undefined,
    valor: valor ? Number(valor) : undefined,
    chave,
    tipoChave: chave ? tipoDaChave(chave) : undefined,
    dinamico: Boolean(conta?.get('25')),
    descricao: conta?.get('02') || undefined,
  }
}

/** Procura códigos Pix copia e cola dentro de um texto qualquer (um por linha). */
export function encontrarPix(texto: string): PixInfo[] {
  const achados: PixInfo[] = []
  for (const linha of texto.split(QUEBRAS)) {
    for (const m of linha.matchAll(/000201.{20,}?6304[0-9A-Fa-f]{4}/g)) {
      const pix = lerPix(m[0])
      if (pix) achados.push(pix)
    }
  }
  return achados
}
