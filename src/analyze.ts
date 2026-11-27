import type { Entrada } from './ai/gemini'
import { extrairUrls } from './engine/normalize'
import { analisarLink, analisarTexto } from './engine/rules'
import type { AnalysisResult, RiskLevel } from './engine/types'
import { sinalDaLista, type ResultadoLista } from './safebrowsing'

const ORDEM: RiskLevel[] = ['baixo', 'medio', 'alto', 'critico']

export type AnalisadorIA = (e: Entrada) => Promise<AnalysisResult>
export type ConsultaListas = (urls: string[]) => Promise<ResultadoLista>

function analisarComRegras(e: Entrada): AnalysisResult | null {
  if (e.tipo === 'link') return analisarLink(e.link)
  if (e.tipo === 'texto') return analisarTexto(e.texto)
  return e.texto?.trim() ? { ...analisarTexto(e.texto), tipoEntrada: 'imagem' } : null
}

function linksDaEntrada(e: Entrada): string[] {
  if (e.tipo === 'link') return [e.link]
  if (e.tipo === 'texto') return extrairUrls(e.texto)
  return []
}

async function combinarIAeRegras(e: Entrada, ia: AnalisadorIA, regras: AnalysisResult | null): Promise<AnalysisResult> {
  let resultadoIA: AnalysisResult
  try {
    resultadoIA = await ia(e)
  } catch (err) {
    if (regras) return regras
    throw new Error('Não foi possível analisar a imagem agora. Tente colar o texto da mensagem.', { cause: err })
  }

  if (regras && ORDEM.indexOf(regras.nivel) > ORDEM.indexOf(resultadoIA.nivel)) {
    const extras = regras.sinais.filter((s) => !resultadoIA.sinais.some((x) => x.titulo === s.titulo))
    return {
      ...resultadoIA,
      nivel: regras.nivel,
      resumo: regras.resumo,
      pontuacao: Math.max(resultadoIA.pontuacao, regras.pontuacao),
      sinais: [...resultadoIA.sinais, ...extras],
    }
  }
  return resultadoIA
}

/**
 * Analisa usando a IA e, se ela falhar, cai para o motor de regras local.
 * Quando os dois funcionam, o nível final nunca fica abaixo do que as regras
 * encontraram — assim um golpe óbvio nunca aparece como "baixo risco".
 * Links também são consultados (em paralelo) na lista de sites perigosos do Google.
 */
export async function analisar(e: Entrada, ia: AnalisadorIA, listas?: ConsultaListas): Promise<AnalysisResult> {
  // Para links, valida antes de gastar chamadas (lança erro amigável se inválido).
  const regras = analisarComRegras(e)
  const links = linksDaEntrada(e)

  const consulta: Promise<ResultadoLista | undefined> =
    listas && links.length ? listas(links).catch(() => ({ estado: 'indisponivel' }) as const) : Promise.resolve(undefined)

  const [resultado, lista] = await Promise.all([combinarIAeRegras(e, ia, regras), consulta])
  if (!lista) return resultado

  if (lista.estado === 'encontrado') {
    return {
      ...resultado,
      nivel: 'critico',
      pontuacao: Math.max(resultado.pontuacao, 99),
      resumo: 'Este link já foi denunciado e está na lista de sites perigosos do Google. Não abra e não digite nenhum dado nele.',
      sinais: [sinalDaLista(lista.ameacas), ...resultado.sinais],
      listaGoogle: 'encontrado',
    }
  }
  return { ...resultado, listaGoogle: lista.estado }
}
