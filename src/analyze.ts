import type { Entrada } from './ai/gemini'
import { analisarLink, analisarTexto } from './engine/rules'
import type { AnalysisResult, RiskLevel } from './engine/types'

const ORDEM: RiskLevel[] = ['baixo', 'medio', 'alto', 'critico']

export type AnalisadorIA = (e: Entrada) => Promise<AnalysisResult>

function analisarComRegras(e: Entrada): AnalysisResult | null {
  if (e.tipo === 'link') return analisarLink(e.link)
  if (e.tipo === 'texto') return analisarTexto(e.texto)
  return e.texto?.trim() ? { ...analisarTexto(e.texto), tipoEntrada: 'imagem' } : null
}

/**
 * Analisa usando a IA e, se ela falhar, cai para o motor de regras local.
 * Quando os dois funcionam, o nível final nunca fica abaixo do que as regras
 * encontraram — assim um golpe óbvio nunca aparece como "baixo risco".
 */
export async function analisar(e: Entrada, ia: AnalisadorIA): Promise<AnalysisResult> {
  // Para links, valida antes de gastar uma chamada de IA (lança erro amigável se inválido).
  const regras = analisarComRegras(e)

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
