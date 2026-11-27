import { useSyncExternalStore } from 'react'

/** Evento do Chrome/Android que permite mostrar o "Instalar app" na hora que a pessoa quiser. */
interface EventoInstalar extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type FormaInstalar = 'instalado' | 'botao' | 'iphone' | 'indisponivel'

let evento: EventoInstalar | null = null
let instalado = false
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((f) => f())

// Precisa ser registrado logo ao abrir o site: o evento pode chegar antes de a página de dicas abrir.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    evento = e as EventoInstalar
    avisar()
  })
  window.addEventListener('appinstalled', () => {
    instalado = true
    evento = null
    avisar()
  })
}

function rodandoComoApp(): boolean {
  return (
    instalado ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function ehIphone(): boolean {
  const ua = navigator.userAgent
  // iPadOS se apresenta como Mac, mas tem tela de toque.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

function formaAtual(): FormaInstalar {
  if (rodandoComoApp()) return 'instalado'
  if (evento) return 'botao'
  if (ehIphone()) return 'iphone'
  return 'indisponivel'
}

export function useFormaInstalar(): FormaInstalar {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    formaAtual,
  )
}

export async function instalar(): Promise<void> {
  if (!evento) return
  await evento.prompt()
  const escolha = await evento.userChoice
  if (escolha.outcome === 'accepted') instalado = true
  evento = null
  avisar()
}
