import { getAI, getGenerativeModel, GoogleAIBackend, ThinkingLevel, type Part } from 'firebase/ai'
import { app } from '../firebase'
import type { AnalysisResult, InputType } from '../engine/types'
import { converterResposta, INSTRUCOES, SCHEMA_RESPOSTA } from './prompt'

/** Modelos tentados em ordem; se um falhar (limite, indisponível), tenta o próximo. */
export const MODELOS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash']

const ai = getAI(app, { backend: new GoogleAIBackend() })

function modelo(nome: string) {
  return getGenerativeModel(ai, {
    model: nome,
    systemInstruction: INSTRUCOES,
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: SCHEMA_RESPOSTA as unknown as Record<string, unknown>,
      temperature: 0.2,
      // Raciocínio curto: a tarefa é simples e a demonstração precisa de resposta rápida.
      ...(nome.includes('lite') ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
    },
  })
}

export type Entrada =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'link'; link: string }
  | { tipo: 'imagem'; base64: string; mimeType: string; texto?: string }

function montarPartes(e: Entrada): (string | Part)[] {
  switch (e.tipo) {
    case 'texto':
      return [`Analise esta mensagem recebida:\n"""\n${e.texto}\n"""`]
    case 'link':
      return [
        `Analise este link recebido (você não consegue abri-lo; avalie pelo endereço): ${e.link}`,
      ]
    case 'imagem':
      return [
        { type: 'inlineData', inlineData: { data: e.base64, mimeType: e.mimeType } },
        'Analise este print de conversa/mensagem recebida.' +
          (e.texto ? `\nO print contém um QR Code, que lemos e que leva a: ${e.texto}\nAvalie também esse destino.` : ''),
      ]
  }
}

function comTempoLimite<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Tempo limite de ${ms / 1000}s excedido`)), ms)
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    )
  })
}

/** Analisa com o Gemini (via Firebase AI Logic), tentando cada modelo da lista. */
export async function analisarComIA(e: Entrada, tempoLimiteMs = 12_000): Promise<AnalysisResult> {
  const tipo: InputType = e.tipo
  let ultimoErro: unknown
  for (const nome of MODELOS) {
    try {
      const res = await comTempoLimite(modelo(nome).generateContent(montarPartes(e)), tempoLimiteMs)
      return converterResposta(res.response.text(), tipo)
    } catch (err) {
      console.warn(`[AntiGolpe] modelo ${nome} falhou:`, err)
      ultimoErro = err
    }
  }
  throw ultimoErro
}
