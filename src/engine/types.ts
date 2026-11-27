import type { Achados } from './achados'

export type RiskLevel = 'baixo' | 'medio' | 'alto' | 'critico'

export type InputType = 'texto' | 'imagem' | 'link'

export interface Signal {
  /** Identificador estável do sinal (usado em testes e recomendações). */
  id: string
  /** Título curto exibido ao usuário. */
  titulo: string
  /** Explicação em linguagem simples de por que isso é suspeito. */
  descricao: string
  /** Peso na pontuação de risco (0-100). */
  peso: number
  /** Trecho exato do conteúdo que mostra o sinal (quando a IA consegue citar). */
  trecho?: string
}

export interface AnalysisResult {
  nivel: RiskLevel
  /** Pontuação de 0 a 100. */
  pontuacao: number
  /** Resumo de uma ou duas frases. */
  resumo: string
  /** Nome do golpe identificado (apenas quando a IA reconhece um). */
  tipoGolpe?: string
  sinais: Signal[]
  recomendacoes: string[]
  /** Pix copia e cola, boletos e telefones estrangeiros encontrados no conteúdo. */
  achados?: Achados
  /** Conteúdo de um QR Code encontrado no print. */
  qrCode?: string
  /** Resultado da consulta à lista de sites perigosos do Google (só quando há links). */
  listaGoogle?: 'encontrado' | 'limpo' | 'indisponivel'
  /** Qual motor produziu o resultado. */
  origem: 'ia' | 'regras'
  tipoEntrada: InputType
}
