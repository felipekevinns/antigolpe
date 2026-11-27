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

describe('analisar + lista do Google (Safe Browsing)', () => {
  const iaBaixo = async () => respostaIA({ nivel: 'baixo', pontuacao: 5, sinais: [], tipoGolpe: undefined, tipoEntrada: 'link' })

  it('link denunciado vira crítico com o sinal do Google em primeiro', async () => {
    const r = await analisar({ tipo: 'link', link: 'https://exemplo.com/x' }, iaBaixo, async () => ({
      estado: 'encontrado',
      ameacas: [{ url: 'https://exemplo.com/x', tipo: 'SOCIAL_ENGINEERING' }],
    }))
    expect(r.nivel).toBe('critico')
    expect(r.listaGoogle).toBe('encontrado')
    expect(r.sinais[0].id).toBe('google-safe-browsing')
    expect(r.sinais[0].descricao).toContain('phishing')
  })

  it('link limpo mantém o resultado e registra que não consta', async () => {
    const r = await analisar({ tipo: 'link', link: 'https://exemplo.com' }, iaBaixo, async () => ({ estado: 'limpo' }))
    expect(r.nivel).toBe('baixo')
    expect(r.listaGoogle).toBe('limpo')
  })

  it('consulta só os links encontrados no texto', async () => {
    const listas = vi.fn(async () => ({ estado: 'limpo' }) as const)
    await analisar({ tipo: 'texto', texto: 'veja bit.ly/abc e https://a.com' }, async () => respostaIA(), listas)
    expect(listas).toHaveBeenCalledWith(expect.arrayContaining(['bit.ly/abc', 'https://a.com']))
  })

  it('texto sem links não consulta o Google', async () => {
    const listas = vi.fn(async () => ({ estado: 'limpo' }) as const)
    const r = await analisar({ tipo: 'texto', texto: 'oi, tudo bem?' }, async () => respostaIA({ nivel: 'baixo' }), listas)
    expect(listas).not.toHaveBeenCalled()
    expect(r.listaGoogle).toBeUndefined()
  })

  it('se a consulta falhar, a análise segue normalmente', async () => {
    const r = await analisar({ tipo: 'link', link: 'http://itau-desbloqueio.xyz' }, () => Promise.reject(new Error('sem IA')), () =>
      Promise.reject(new Error('sem rede')),
    )
    expect(r.origem).toBe('regras')
    expect(r.listaGoogle).toBe('indisponivel')
  })
})
