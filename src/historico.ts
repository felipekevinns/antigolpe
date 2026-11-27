import { useSyncExternalStore } from 'react'
import type { AnalysisResult } from './engine/types'

export interface ItemHistorico {
  id: string
  numero: number
  data: number
  /** Texto ou link analisado. Prints não são guardados (privacidade e espaço). */
  conteudo: string
  resultado: AnalysisResult
}

const CHAVE = 'antigolpe:historico'
const CHAVE_CONTADOR = 'antigolpe:contador'
const LIMITE = 50

let cache: ItemHistorico[] | null = null
const ouvintes = new Set<() => void>()

function ler(): ItemHistorico[] {
  if (cache) return cache
  try {
    cache = JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as ItemHistorico[]
  } catch {
    cache = []
  }
  return cache
}

function gravar(itens: ItemHistorico[]) {
  cache = itens
  try {
    localStorage.setItem(CHAVE, JSON.stringify(itens))
  } catch {
    // Armazenamento cheio ou bloqueado (aba anônima): segue só em memória.
  }
  ouvintes.forEach((f) => f())
}

export function proximoNumero(): number {
  let n = 1
  try {
    n = Number(localStorage.getItem(CHAVE_CONTADOR) ?? '0') + 1
    localStorage.setItem(CHAVE_CONTADOR, String(n))
  } catch {
    n = ler().length + 1
  }
  return n
}

export function adicionar(conteudo: string, resultado: AnalysisResult): ItemHistorico {
  const item: ItemHistorico = {
    id: crypto.randomUUID(),
    numero: proximoNumero(),
    data: Date.now(),
    conteudo,
    resultado,
  }
  gravar([item, ...ler()].slice(0, LIMITE))
  return item
}

export function remover(id: string) {
  gravar(ler().filter((i) => i.id !== id))
}

export function limpar() {
  gravar([])
}

export function buscar(id: string): ItemHistorico | undefined {
  return ler().find((i) => i.id === id)
}

function inscrever(f: () => void) {
  ouvintes.add(f)
  const aoMudarEmOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE) {
      cache = null
      f()
    }
  }
  window.addEventListener('storage', aoMudarEmOutraAba)
  return () => {
    ouvintes.delete(f)
    window.removeEventListener('storage', aoMudarEmOutraAba)
  }
}

export function useHistorico(): ItemHistorico[] {
  return useSyncExternalStore(inscrever, ler)
}
