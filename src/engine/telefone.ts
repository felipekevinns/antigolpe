/** Números de telefone citados na mensagem — números estrangeiros são comuns em golpes de "emprego" e investimento. */

const PAISES: Record<string, string> = {
  '1': 'EUA ou Canadá',
  '7': 'Rússia',
  '20': 'Egito',
  '27': 'África do Sul',
  '44': 'Reino Unido',
  '49': 'Alemanha',
  '52': 'México',
  '54': 'Argentina',
  '56': 'Chile',
  '57': 'Colômbia',
  '58': 'Venezuela',
  '60': 'Malásia',
  '62': 'Indonésia',
  '63': 'Filipinas',
  '66': 'Tailândia',
  '84': 'Vietnã',
  '86': 'China',
  '91': 'Índia',
  '92': 'Paquistão',
  '212': 'Marrocos',
  '233': 'Gana',
  '234': 'Nigéria',
  '254': 'Quênia',
  '351': 'Portugal',
  '595': 'Paraguai',
  '598': 'Uruguai',
  '855': 'Camboja',
  '880': 'Bangladesh',
  '971': 'Emirados Árabes',
}

export interface TelefoneEstrangeiro {
  numero: string
  ddi: string
  pais: string
}

/** Encontra números com código de país (+XX) que não sejam do Brasil (+55). */
export function telefonesEstrangeiros(texto: string): TelefoneEstrangeiro[] {
  const achados: TelefoneEstrangeiro[] = []
  for (const m of texto.matchAll(/\+\s?(\d[\d\s().-]{6,20}\d)/g)) {
    const digitos = m[1].replace(/\D/g, '')
    if (digitos.length < 8 || digitos.length > 15 || digitos.startsWith('55')) continue
    const ddi = ['3', '2', '1'].map((n) => digitos.slice(0, Number(n))).find((p) => PAISES[p]) ?? digitos.slice(0, 2)
    achados.push({ numero: m[0].trim(), ddi, pais: PAISES[ddi] ?? 'outro país' })
  }
  return achados
}
