import { useSyncExternalStore } from 'react'

export type Rota =
  | { pagina: 'analisar' }
  | { pagina: 'historico' }
  | { pagina: 'laudo'; id: string }
  | { pagina: 'dicas' }
  | { pagina: 'quiz' }

function lerRota(): Rota {
  const partes = location.hash.replace(/^#\/?/, '').split('/')
  if (partes[0] === 'historico' && partes[1]) return { pagina: 'laudo', id: partes[1] }
  if (partes[0] === 'historico') return { pagina: 'historico' }
  if (partes[0] === 'dicas') return { pagina: 'dicas' }
  if (partes[0] === 'quiz') return { pagina: 'quiz' }
  return { pagina: 'analisar' }
}

let atual = lerRota()
let hashAtual = location.hash

function inscrever(f: () => void) {
  const aoMudar = () => {
    if (location.hash === hashAtual) return
    hashAtual = location.hash
    atual = lerRota()
    window.scrollTo({ top: 0 })
    f()
  }
  window.addEventListener('hashchange', aoMudar)
  return () => window.removeEventListener('hashchange', aoMudar)
}

export function useRota(): Rota {
  return useSyncExternalStore(inscrever, () => atual)
}

export function href(r: Rota): string {
  switch (r.pagina) {
    case 'analisar':
      return '#/'
    case 'historico':
      return '#/historico'
    case 'laudo':
      return `#/historico/${r.id}`
    case 'dicas':
      return '#/dicas'
    case 'quiz':
      return '#/quiz'
  }
}
