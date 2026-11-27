import { describe, expect, it, vi } from 'vitest'
import { converterResposta } from './ai/prompt'
import { analisar } from './analyze'
import type { AnalysisResult } from './engine/types'

const GOLPE = 'Oi mãe, troquei de número. Me faz um pix? Preciso de dinheiro, te devolvo amanhã'

function respostaIA(parcial: Partial<AnalysisResult> = {}): AnalysisResult {
  return {
    nivel: 'critico',
    pontuacao: 95,
    resumo: 'Golpe do falso parente.',
    tipoGolpe: 'Falso parente',
    sinais: [{ id: 'ia-0', titulo: 'Número novo', descricao: 'Diz que trocou de número.', peso: 40 }],
    recomendacoes: ['Ligue para o número antigo.'],
    origem: 'ia',
    tipoEntrada: 'texto',
    ...parcial,
  }
}

describe('analisar (orquestração IA + regras)', () => {
  it('usa o resultado da IA quando ela responde', async () => {
    const r = await analisar({ tipo: 'texto', texto: GOLPE }, async () => respostaIA())
    expect(r.origem).toBe('ia')
    expect(r.tipoGolpe).toBe('Falso parente')
  })

  it('cai para as regras quando a IA falha', async () => {
    const r = await analisar({ tipo: 'texto', texto: GOLPE }, async () => {
      throw new Error('cota excedida')
    })
    expect(r.origem).toBe('regras')
    expect(r.nivel).toBe('critico')
  })

  it('cai para as regras em links quando a IA falha', async () => {
    const r = await analisar({ tipo: 'link', link: 'http://itau-desbloqueio.xyz' }, () => Promise.reject(new Error('offline')))
    expect(r.origem).toBe('regras')
    expect(['alto', 'critico']).toContain(r.nivel)
  })

  it('nunca deixa a IA rebaixar um golpe óbvio', async () => {
    const r = await analisar({ tipo: 'texto', texto: GOLPE }, async () => respostaIA({ nivel: 'baixo', pontuacao: 5, sinais: [] }))
    expect(r.nivel).toBe('critico')
    expect(r.sinais.length).toBeGreaterThan(0)
  })

  it('não chama a IA para link inválido', async () => {
    const ia = vi.fn(async () => respostaIA())
    await expect(analisar({ tipo: 'link', link: 'nao é link' }, ia)).rejects.toThrow(/Link inválido/)
    expect(ia).not.toHaveBeenCalled()
  })

  it('imagem sem texto: se a IA falhar, mostra erro amigável', async () => {
    await expect(
      analisar({ tipo: 'imagem', base64: 'x', mimeType: 'image/png' }, () => Promise.reject(new Error('x'))),
    ).rejects.toThrow(/colar o texto/)
  })
})

describe('converterResposta', () => {
  const valida = {
    nivel: 'alto',
    pontuacao: 62.4,
    resumo: 'Suspeito.',
    tipoGolpe: 'Nenhum',
    sinais: [{ titulo: 'Link estranho', descricao: 'Domínio .xyz', gravidade: 'alta' }],
    recomendacoes: ['Não clique.', ''],
  }

  it('converte JSON válido', () => {
    const r = converterResposta(JSON.stringify(valida), 'link')
    expect(r).toMatchObject({ nivel: 'alto', pontuacao: 62, origem: 'ia', tipoEntrada: 'link', tipoGolpe: undefined })
    expect(r.sinais[0].peso).toBe(40)
    expect(r.recomendacoes).toEqual(['Não clique.'])
  })

  it('rejeita JSON quebrado ou nível inválido', () => {
    expect(() => converterResposta('não é json', 'texto')).toThrow()
    expect(() => converterResposta(JSON.stringify({ ...valida, nivel: 'talvez' }), 'texto')).toThrow()
  })
})
