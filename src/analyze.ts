import type { Entrada } from './ai/gemini'
import { extrairAchados, sinaisDosAchados, temAchados } from './engine/achados'
import { extrairUrls } from './engine/normalize'
import { analisarLink, analisarTexto, nivelPorPontuacao } from './engine/rules'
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

function textoDaEntrada(e: Entrada): string {
  if (e.tipo === 'texto') return e.texto
  if (e.tipo === 'imagem') return e.texto ?? ''
  return ''
}

function linksDaEntrada(e: Entrada): string[] {
  if (e.tipo === 'link') return [e.link]
  return extrairUrls(textoDaEntrada(e))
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
 * Fatos verificados (Pix, boleto, telefone estrangeiro) entram no resultado mesmo
 * quando a IA respondeu — são conferências matemáticas, não opinião.
 */
function anexarAchados(resultado: AnalysisResult, e: Entrada): AnalysisResult {
  const texto = textoDaEntrada(e)
  if (!texto) return resultado
  const achados = extrairAchados(texto)
  if (!temAchados(achados)) return resultado

  // Os fatos vêm sempre primeiro na lista: são a prova mais forte do laudo.
  const fatos = sinaisDosAchados(texto, achados)
  const idsFatos = new Set(fatos.map((s) => s.id))
  const outros = resultado.sinais.filter((s) => !idsFatos.has(s.id))
  const pesoFatos = fatos.reduce((soma, s) => soma + s.peso, 0)
  const pontuacao = Math.min(100, Math.max(resultado.pontuacao, pesoFatos))
  const nivelFatos = nivelPorPontuacao(pesoFatos)
  const nivel = ORDEM.indexOf(nivelFatos) > ORDEM.indexOf(resultado.nivel) ? nivelFatos : resultado.nivel
  return {
    ...resultado,
    nivel,
    pontuacao: Math.max(pontuacao, resultado.pontuacao),
    sinais: [...fatos, ...outros],
    achados,
  }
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

  const [combinado, lista] = await Promise.all([combinarIAeRegras(e, ia, regras), consulta])
  const resultado = anexarAchados(combinado, e)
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
