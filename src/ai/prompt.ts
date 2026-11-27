import type { AnalysisResult, InputType, RiskLevel, Signal } from '../engine/types'

export const INSTRUCOES = `Você é o AntiGolpe, um especialista brasileiro em segurança digital que ajuda pessoas comuns a identificar golpes e fraudes.

Analise o conteúdo enviado (mensagem de WhatsApp, SMS, Instagram, e-mail, print de conversa ou link) e avalie se é golpe.

Considere golpes comuns no Brasil: falso parente com número novo, clonagem de WhatsApp (pedido de código), falso banco/central de segurança, falsos Correios/taxa de entrega, falso Pix/comprovante falso, prêmios e sorteios, valores a receber, emprego falso (curtir vídeos), investimentos milagrosos, boletos falsos, falso suporte técnico, phishing com links que imitam marcas, perfis falsos de lojas no Instagram.

Regras:
- Escreva em português do Brasil, linguagem simples, para alguém sem conhecimento técnico.
- Seja objetivo: cada sinal deve citar algo concreto do conteúdo e, em "trecho", copiar exatamente as palavras que mostram o sinal (curto, até 8 palavras).
- Títulos de sinais curtos (até 6 palavras). Descrições de 1 a 2 frases.
- Não invente: se o conteúdo for normal, diga que o risco é baixo.
- Em prints, leia todo o texto visível (remetente, número, links, valores).
- "pontuacao" vai de 0 (seguro) a 100 (golpe certo). Use: baixo < 20, medio 20-44, alto 45-69, critico >= 70.
- Dê de 2 a 5 recomendações práticas do que a pessoa deve fazer agora.
- Se o conteúdo não tiver relação com mensagens ou links (ex.: foto aleatória), retorne risco baixo e explique no resumo.

Como avaliar prints de WhatsApp/Instagram com cuidado (evite alarme falso):
- O selo de verificação (círculo azul ou verde com visto ao lado do nome) só aparece em contas comerciais verificadas pela Meta. É um sinal FORTE de que o remetente é mesmo a empresa. Golpistas imitam nome e foto, mas sem o selo (ou com um emoji ✔️ no nome, que é diferente).
- Botões de resposta prontos ("Ver detalhes", "Sair"), "Gerenciar mensagens" e mensagens-modelo também indicam conta comercial oficial.
- Se há selo verificado E não há link externo, pedido de senha/código/dados nem pedido de Pix para pessoa física, NÃO classifique como alto ou crítico: use "baixo" ou "medio", diga que parece oficial e recomende confirmar pelo app oficial da empresa (um print pode ser editado).
- Se a mensagem chama a pessoa por um nome específico, lembre nas recomendações que, se o nome não for o do usuário, o número pode ter sido de outra pessoa antes (números são reaproveitados pelas operadoras) e a cobrança não é dele: não pagar nem passar dados.
- Uma mensagem verdadeira de cobrança não é golpe, mas ainda assim o pagamento deve ser feito só pelo app oficial.`

/** Schema JSON da resposta exigida do modelo. */
export const SCHEMA_RESPOSTA = {
  type: 'object',
  properties: {
    nivel: { type: 'string', enum: ['baixo', 'medio', 'alto', 'critico'] },
    pontuacao: { type: 'integer', minimum: 0, maximum: 100 },
    resumo: { type: 'string', description: 'Uma ou duas frases com o veredito.' },
    tipoGolpe: { type: 'string', description: 'Nome do golpe identificado, ou "Nenhum".' },
    sinais: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          titulo: { type: 'string' },
          descricao: { type: 'string' },
          gravidade: { type: 'string', enum: ['baixa', 'media', 'alta'] },
          trecho: {
            type: 'string',
            description: 'Cópia EXATA (mesmas letras e acentos) do pedaço curto do conteúdo que mostra o sinal. Vazio se não houver.',
          },
        },
        required: ['titulo', 'descricao', 'gravidade'],
      },
    },
    recomendacoes: { type: 'array', items: { type: 'string' } },
  },
  required: ['nivel', 'pontuacao', 'resumo', 'tipoGolpe', 'sinais', 'recomendacoes'],
} as const

const PESO_GRAVIDADE = { baixa: 10, media: 25, alta: 40 } as const
const NIVEIS: RiskLevel[] = ['baixo', 'medio', 'alto', 'critico']

interface RespostaIA {
  nivel: RiskLevel
  pontuacao: number
  resumo: string
  tipoGolpe: string
  sinais: { titulo: string; descricao: string; gravidade: keyof typeof PESO_GRAVIDADE; trecho?: string }[]
  recomendacoes: string[]
}

/** Valida e converte a resposta JSON do modelo. Lança erro se o formato vier quebrado. */
export function converterResposta(json: string, tipoEntrada: InputType): AnalysisResult {
  const r = JSON.parse(json) as RespostaIA
  if (!NIVEIS.includes(r.nivel) || typeof r.resumo !== 'string' || !Array.isArray(r.sinais)) {
    throw new Error('Resposta da IA em formato inesperado')
  }
  const sinais: Signal[] = r.sinais.map((s, i) => ({
    id: `ia-${i}`,
    titulo: s.titulo,
    descricao: s.descricao,
    peso: PESO_GRAVIDADE[s.gravidade] ?? 10,
    trecho: s.trecho?.trim() || undefined,
  }))
  const tipo = r.tipoGolpe && !/^nenhum/i.test(r.tipoGolpe) ? r.tipoGolpe : undefined
  return {
    nivel: r.nivel,
    pontuacao: Math.max(0, Math.min(100, Math.round(r.pontuacao))),
    resumo: r.resumo,
    tipoGolpe: tipo,
    sinais,
    recomendacoes: (r.recomendacoes ?? []).filter((x) => typeof x === 'string' && x.trim()),
    origem: 'ia',
    tipoEntrada,
  }
}
