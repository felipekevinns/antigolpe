import { describe, expect, it } from 'vitest'
import { dividirEmPedacos, encontrarTrechos } from './highlight'
import { dissecarUrl } from './url'

const marcados = (texto: string, ...args: Parameters<typeof encontrarTrechos> extends [string, ...infer R] ? R : never) =>
  encontrarTrechos(texto, ...args).map((t) => texto.slice(t.inicio, t.fim))

describe('encontrarTrechos', () => {
  it('marca o trecho original, com acentos e maiúsculas', () => {
    expect(marcados('Oi MÃE, Troquei de Número, salva esse')).toEqual(expect.arrayContaining(['Troquei de Número']))
  })

  it('mapeia corretamente com espaços repetidos e quebras de linha', () => {
    const texto = 'Olá!\n\nme   passa o código   que chegou'
    const r = marcados(texto)
    expect(r.some((t) => t.includes('código'))).toBe(true)
  })

  it('marca links suspeitos', () => {
    expect(marcados('Acesse http://itau-seguro.xyz/login agora')).toContain('http://itau-seguro.xyz/login')
  })

  it('marca citações da IA', () => {
    const texto = 'Promoção imperdível só para você'
    const r = marcados(texto, [{ id: 'ia-0', titulo: 'Exagero', descricao: '', peso: 10, trecho: 'promoção imperdível' }])
    expect(r).toContain('Promoção imperdível')
  })

  it('mescla trechos sobrepostos', () => {
    const t = encontrarTrechos('pague a taxa de entrega urgente', [
      { id: 'ia-0', titulo: 'Taxa', descricao: '', peso: 10, trecho: 'a taxa de entrega urgente' },
    ])
    expect(t).toHaveLength(1)
  })

  it('mensagem comum não tem marcações', () => {
    expect(encontrarTrechos('Bom dia, vamos almoçar amanhã?')).toEqual([])
  })
})

describe('dividirEmPedacos', () => {
  it('remonta o texto original sem perder nada', () => {
    const texto = 'Oi, troquei de número. Me faz um pix? bit.ly/x'
    const pedacos = dividirEmPedacos(texto, encontrarTrechos(texto))
    expect(pedacos.map((p) => p.texto).join('')).toBe(texto)
    expect(pedacos.some((p) => p.motivo)).toBe(true)
  })
})

describe('dissecarUrl', () => {
  it('separa subdomínio enganoso do domínio real', () => {
    expect(dissecarUrl('https://bradesco.seguranca-cliente.online/atendimento')).toMatchObject({
      antes: 'bradesco.',
      dominio: 'seguranca-cliente.online',
      depois: '/atendimento',
    })
  })

  it('entende .com.br e .gov.br', () => {
    expect(dissecarUrl('https://www.correios.com.br')?.dominio).toBe('correios.com.br')
    expect(dissecarUrl('gov.br')?.dominio).toBe('gov.br')
  })

  it('mostra o disfarce antes do @', () => {
    expect(dissecarUrl('https://www.gov.br@valores-receber.top/x')).toMatchObject({
      disfarce: 'www.gov.br@',
      dominio: 'valores-receber.top',
    })
  })

  it('retorna null para texto que não é link', () => {
    expect(dissecarUrl('olá mundo')).toBeNull()
  })
})
