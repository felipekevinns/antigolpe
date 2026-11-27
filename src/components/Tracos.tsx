/* Traços desenhados para este projeto — nada de biblioteca de ícones. */

export function Seta({ className = 'botao__seta', volta = false }: { className?: string; volta?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={volta ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M2 12h18" stroke="currentColor" strokeWidth="1.8" />
      <path d="M14 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="miter" />
    </svg>
  )
}

export function Visto() {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2 7.5l3.2 3L12 3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
    </svg>
  )
}
