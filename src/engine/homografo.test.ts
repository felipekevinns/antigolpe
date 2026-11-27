import { describe, expect, it } from 'vitest'
import { extrairUrls } from './normalize'
import { analisarHomografo, decodificarPunycode, hostParaUnicode } from './homografo'
import { analisarLink, analisarTexto } from './rules'
import { dissecarUrl } from './url'

// Letras de outros alfabetos, escritas por código para deixar claro que NÃO são as latinas.
const I_CIRILICO = 'і' // і
const A_CIRILICO = 'а' // а
const O_CIRILICO = 'о' // о
const P_CIRILICO = 'р' // р
const O_GREGO = 'ο' // ο

describe('punycode', () => {
  it('decodifica exemplos conhecidos', () => {
    expect(decodificarPunycode('bcher-kva')).toBe('bücher')
    expect(decodificarPunycode('mnchen-3ya')).toBe('münchen')
    expect(hostParaUnicode('www.xn--tau-ihd.com.br')).toBe(`www.${I_CIRILICO}tau.com.br`)
  })

  it('deixa domínios normais como estão', () => {
    expect(hostParaUnicode('www.itau.com.br')).toBe('www.itau.com.br')
  })
})

describe('analisarHomografo', () => {
  it('encontra a letra estrangeira e o que ela imita', () => {
    const r = analisarHomografo(new URL(`https://${I_CIRILICO}tau.com.br`).hostname)
    expect(r.esqueleto).toBe('itau.com.br')
    expect(r.estrangeiras).toEqual([{ indice: 0, letra: I_CIRILICO, alfabeto: 'cirílico', imita: 'i' }])
  })

  it('acentos do português não contam como alfabeto estrangeiro', () => {
    const r = analisarHomografo(new URL('https://pão-de-açúcar.com.br').hostname)
    expect(r.estrangeiras).toEqual([])
    expect(r.soAcentos).toBe(true)
  })
})

describe('golpe de letras estrangeiras (homógrafo)', () => {
  it.each([
    [`https://www.${I_CIRILICO}tau.com.br/login`, 'itau.com.br'],
    [`https://${P_CIRILICO}icpay.com`, 'picpay.com'],
    [`https://www.p${A_CIRILICO}ypal.com`, 'paypal.com'],
    [`https://g${O_GREGO}v.br`, 'gov.br'],
    [`https://www.c${O_CIRILICO}rreios.com.br`, 'correios.com.br'],
  ])('%s é crítico e identificado como cópia de %s', (link, oficial) => {
    const r = analisarLink(link)
    expect(r.nivel).toBe('critico')
    expect(r.sinais.find((s) => s.id === 'url-homografo')?.titulo).toContain(oficial)
  })

  it('domínio estrangeiro que não imita marca ainda é sinalizado', () => {
    const r = analisarLink(`https://l${O_CIRILICO}ja-promo${O_CIRILICO}cao.com`)
    expect(r.sinais.map((s) => s.id)).toContain('url-homografo')
    expect(['alto', 'critico']).toContain(r.nivel)
  })

  it('encontra o link disfarçado dentro de uma mensagem (sem http)', () => {
    const texto = `Seu acesso foi bloqueado. Regularize em ${I_CIRILICO}tau.com.br/seguro`
    expect(extrairUrls(texto)).toEqual([`${I_CIRILICO}tau.com.br/seguro`])
    expect(analisarTexto(texto).nivel).toBe('critico')
  })

  it('o site oficial de verdade continua limpo', () => {
    expect(analisarLink('https://www.itau.com.br/login').sinais.map((s) => s.id)).not.toContain('url-homografo')
  })

  it('o laudo mostra a letra marcada e como o computador lê', () => {
    const d = dissecarUrl(`https://www.${I_CIRILICO}tau.com.br/login`)
    expect(d?.dominio).toBe(`${I_CIRILICO}tau.com.br`)
    expect(d?.homografo?.computador).toBe('xn--tau-ihd.com.br')
    expect(d?.homografo?.letras[0]).toMatchObject({ letra: I_CIRILICO, alfabeto: 'cirílico', imita: 'i' })
  })
})
