import { describe, expect, it } from 'vitest'
import { extrairUrls } from './normalize'
import { analisarLink, analisarTexto, nivelPorPontuacao } from './rules'
import type { RiskLevel } from './types'

const ORDEM: RiskLevel[] = ['baixo', 'medio', 'alto', 'critico']
const peloMenos = (nivel: RiskLevel, minimo: RiskLevel) => ORDEM.indexOf(nivel) >= ORDEM.indexOf(minimo)

const GOLPES: { nome: string; texto: string; minimo: RiskLevel; sinal: string }[] = [
  {
    nome: 'troquei de número + pedido de dinheiro',
    texto: 'Oi mãe, troquei de número, salva esse aqui. Preciso de um dinheiro pra pagar uma conta, me faz um pix? Te devolvo amanhã',
    minimo: 'critico',
    sinal: 'numero-novo',
  },
  {
    nome: 'clonagem de WhatsApp pedindo código',
    texto: 'Olá! Te enviei um código de 6 dígitos por engano, pode me passar o código que chegou aí?',
    minimo: 'alto',
    sinal: 'codigo-verificacao',
  },
  {
    nome: 'falso banco com link',
    texto: 'ITAU: Sua conta foi bloqueada por acesso incomum. Regularize imediatamente em https://itau-seguranca.xyz/login',
    minimo: 'critico',
    sinal: 'url-imitacao-marca',
  },
  {
    nome: 'falsos Correios cobrando taxa',
    texto: 'CORREIOS: Sua encomenda está retida. Pague a taxa de liberação de R$ 7,90 até hoje: bit.ly/rastreio-br',
    minimo: 'critico',
    sinal: 'entrega-taxa',
  },
  {
    nome: 'prêmio falso',
    texto: 'Parabéns! Você foi sorteado e ganhou um iPhone. Resgate seu prêmio informe seu CPF em premios-shopee.top',
    minimo: 'critico',
    sinal: 'premio',
  },
  {
    nome: 'emprego falso',
    texto: 'Vaga home office! Ganhe R$ 300 por dia só para curtir vídeos no YouTube. Sem experiência, renda extra garantida.',
    minimo: 'alto',
    sinal: 'emprego-falso',
  },
  {
    nome: 'nome negativado',
    texto: 'Prezado cliente, seu CPF será negativado. Dívida pendente com acordo com desconto apenas hoje. Pague o boleto.',
    minimo: 'alto',
    sinal: 'divida-multa',
  },
  {
    nome: 'investimento milagroso',
    texto: 'Invista em cripto com lucro garantido! Rendimento de 30% ao dia, dobre seu dinheiro em uma semana.',
    minimo: 'alto',
    sinal: 'investimento',
  },
  {
    nome: 'pedido de senha',
    texto: 'Nubank informa: para evitar o bloqueio, confirme seu cpf e sua senha do aplicativo respondendo esta mensagem.',
    minimo: 'critico',
    sinal: 'dados-sensiveis',
  },
  {
    nome: 'valores a receber com link disfarçado',
    texto: 'GOV.BR: Você tem valores a receber! Consulte agora mesmo: http://gov-br-valores.online/consulta',
    minimo: 'critico',
    sinal: 'premio',
  },
  {
    nome: 'link com letra trocada',
    texto: 'Acesse nubamk.com.br para atualizar seus dados',
    minimo: 'alto',
    sinal: 'url-imitacao-marca',
  },
]

const LEGITIMAS: string[] = [
  'Oi! Vamos almoçar amanhã ao meio-dia? Me avisa se puder.',
  'Bom dia, a reunião de hoje foi remarcada para as 15h. Abraços.',
  'Seu pedido #48213 foi enviado e chega em 3 dias úteis. Acompanhe pelo app da loja.',
  'Te mandei o link da aula: https://www.youtube.com/watch?v=abc123',
  'Feliz aniversário!! Muita saúde e sucesso pra você 🎉',
  'Lembrete: consulta com o dentista na quinta às 9h.',
  'O trabalho de Engenharia de Software tem que ser entregue até sexta.',
  'Acabei de chegar em casa, depois te ligo.',
]

describe('analisarTexto — golpes', () => {
  for (const g of GOLPES) {
    it(`detecta: ${g.nome}`, () => {
      const r = analisarTexto(g.texto)
      expect(r.sinais.map((s) => s.id)).toContain(g.sinal)
      expect(peloMenos(r.nivel, g.minimo), `nível ${r.nivel} (${r.pontuacao}) abaixo de ${g.minimo}`).toBe(true)
      expect(r.recomendacoes.length).toBeGreaterThan(0)
      expect(r.origem).toBe('regras')
    })
  }
})

describe('analisarTexto — mensagens legítimas', () => {
  for (const texto of LEGITIMAS) {
    it(`não acusa: "${texto.slice(0, 40)}…"`, () => {
      const r = analisarTexto(texto)
      expect(r.nivel, `sinais: ${r.sinais.map((s) => s.id).join(', ')}`).toBe('baixo')
    })
  }

  it('texto vazio é baixo risco', () => {
    expect(analisarTexto('').nivel).toBe('baixo')
  })
})

describe('analisarLink', () => {
  it.each([
    ['https://www.itau.com.br', 'baixo'],
    ['https://nubank.com.br/cartao', 'baixo'],
    ['https://www.gov.br/receitafederal', 'baixo'],
    ['correios.com.br', 'baixo'],
    ['https://github.com', 'baixo'],
  ] as const)('site oficial %s é %s', (link, nivel) => {
    expect(analisarLink(link).nivel).toBe(nivel)
  })

  it.each([
    'http://itau-desbloqueio.xyz/login',
    'https://bradesco.seguranca-cliente.online/atualizar',
    'http://192.168.10.5/caixa/login',
    'https://correios-rastreio-taxa.top',
    'http://www.paypal.com@evil.example.com/login',
  ])('link perigoso %s é pelo menos alto', (link) => {
    const r = analisarLink(link)
    expect(peloMenos(r.nivel, 'alto'), `${r.nivel} (${r.pontuacao})`).toBe(true)
  })

  it('encurtador sozinho é médio', () => {
    expect(analisarLink('https://bit.ly/abc').nivel).toBe('medio')
  })

  it('rejeita link inválido', () => {
    expect(() => analisarLink('isso não é um link')).toThrow()
  })
})

describe('extrairUrls', () => {
  it('encontra links com e sem http e ignora e-mails', () => {
    const urls = extrairUrls('Veja https://a.com/x, também b.xyz e fale com joao@empresa.com.br.')
    expect(urls).toEqual(['https://a.com/x', 'b.xyz'])
  })
})

describe('nivelPorPontuacao', () => {
  it('respeita as faixas', () => {
    expect(nivelPorPontuacao(0)).toBe('baixo')
    expect(nivelPorPontuacao(20)).toBe('medio')
    expect(nivelPorPontuacao(45)).toBe('alto')
    expect(nivelPorPontuacao(70)).toBe('critico')
  })
})
