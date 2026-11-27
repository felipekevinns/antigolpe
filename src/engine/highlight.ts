import { extrairUrls } from './normalize'
import { REGRAS } from './rules'
import type { Signal } from './types'
import { analisarUrl } from './url'

export interface Trecho {
  inicio: number
  fim: number
  motivo: string
}

export interface Pedaco {
  texto: string
  motivo?: string
}

/**
 * Normaliza o texto como o motor de regras faz, mas guarda, para cada caractere
 * normalizado, a posição dele no texto original — assim conseguimos marcar o trecho certo.
 */
function normalizarComMapa(texto: string): { norm: string; mapa: number[] } {
  let norm = ''
  const mapa: number[] = []
  let anteriorEspaco = true
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i]
    if (/\s/.test(ch)) {
      if (!anteriorEspaco) {
        norm += ' '
        mapa.push(i)
      }
      anteriorEspaco = true
      continue
    }
    anteriorEspaco = false
    for (const c of ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()) {
      norm += c
      mapa.push(i)
    }
  }
  return { norm, mapa }
}

const TAMANHO_MAXIMO = 60

/** Encontra os trechos do texto que dispararam regras, links suspeitos e citações da IA. */
export function encontrarTrechos(texto: string, sinaisIA: Signal[] = []): Trecho[] {
  const trechos: Trecho[] = []
  const { norm, mapa } = normalizarComMapa(texto)

  for (const regra of REGRAS) {
    for (const padrao of regra.padroes) {
      const re = new RegExp(padrao.source, padrao.flags.includes('g') ? padrao.flags : padrao.flags + 'g')
      for (const m of norm.matchAll(re)) {
        if (!m[0].trim() || m[0].length > TAMANHO_MAXIMO || m.index === undefined) continue
        trechos.push({
          inicio: mapa[m.index],
          fim: mapa[m.index + m[0].length - 1] + 1,
          motivo: regra.titulo,
        })
      }
    }
  }

  for (const url of extrairUrls(texto)) {
    const sinais = analisarUrl(url)
    if (sinais.length === 0) continue
    const inicio = texto.indexOf(url)
    if (inicio >= 0) trechos.push({ inicio, fim: inicio + url.length, motivo: sinais[0].titulo })
  }

  const minusculo = texto.toLowerCase()
  for (const s of sinaisIA) {
    const citacao = s.trecho?.trim()
    if (!citacao || citacao.length < 3) continue
    const inicio = minusculo.indexOf(citacao.toLowerCase())
    if (inicio >= 0) trechos.push({ inicio, fim: inicio + citacao.length, motivo: s.titulo })
  }

  return mesclar(trechos)
}

function mesclar(trechos: Trecho[]): Trecho[] {
  const ordenados = [...trechos].sort((a, b) => a.inicio - b.inicio || b.fim - a.fim)
  const resultado: Trecho[] = []
  for (const t of ordenados) {
    const ultimo = resultado[resultado.length - 1]
    if (ultimo && t.inicio <= ultimo.fim) {
      ultimo.fim = Math.max(ultimo.fim, t.fim)
      if (!ultimo.motivo.includes(t.motivo)) ultimo.motivo += ' · ' + t.motivo
    } else {
      resultado.push({ ...t })
    }
  }
  return resultado
}

/** Divide o texto em pedaços normais e marcados, prontos para renderizar. */
export function dividirEmPedacos(texto: string, trechos: Trecho[]): Pedaco[] {
  const pedacos: Pedaco[] = []
  let pos = 0
  for (const t of trechos) {
    if (t.inicio > pos) pedacos.push({ texto: texto.slice(pos, t.inicio) })
    pedacos.push({ texto: texto.slice(t.inicio, t.fim), motivo: t.motivo })
    pos = t.fim
  }
  if (pos < texto.length) pedacos.push({ texto: texto.slice(pos) })
  return pedacos
}
