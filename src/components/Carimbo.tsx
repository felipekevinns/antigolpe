import { useId } from 'react'
import type { RiskLevel } from '../engine/types'

const PALAVRAS: Record<RiskLevel, string[]> = {
  critico: ['GOLPE'],
  alto: ['ALTO', 'RISCO'],
  medio: ['CUIDADO'],
  baixo: ['BAIXO', 'RISCO'],
}

export function Carimbo({ nivel, numero }: { nivel: RiskLevel; numero: number }) {
  const linhas = PALAVRAS[nivel]
  const maior = Math.max(...linhas.map((l) => l.length))
  const tamanho = maior <= 5 ? 19 : maior <= 6 ? 16 : 13
  const n = String(numero).padStart(4, '0')
  const id = useId().replace(/:/g, '')
  const filtro = `tinta-${id}`
  const arco = `arco-${id}`

  return (
    <div className="carimbo" aria-hidden="true">
      <svg viewBox="-64 -64 128 128">
        <defs>
          {/* Textura de tinta: bordas levemente irregulares, como carimbo de verdade */}
          <filter id={filtro} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={numero % 50} />
            <feDisplacementMap in="SourceGraphic" scale="2.2" />
            <feComponentTransfer>
              <feFuncA type="discrete" tableValues="0 1 1 1 1 1 0.85 1" />
            </feComponentTransfer>
          </filter>
          <path id={arco} d="M -52 0 A 52 52 0 1 1 52 0 A 52 52 0 1 1 -52 0" />
        </defs>
        <g filter={`url(#${filtro})`}>
          <circle r="60" fill="none" stroke="currentColor" strokeWidth="3.2" />
          <circle r="44" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <text fontSize="7.4" letterSpacing="1.6">
            <textPath href={`#${arco}`} startOffset="0">
              ANTIGOLPE · LAUDO Nº {n} · VERIFICADO ·
            </textPath>
          </text>
          <line x1="-30" x2="30" y1={linhas.length > 1 ? -20 : -14} y2={linhas.length > 1 ? -20 : -14} stroke="currentColor" strokeWidth="1" />
          <line x1="-30" x2="30" y1={linhas.length > 1 ? 21 : 15} y2={linhas.length > 1 ? 21 : 15} stroke="currentColor" strokeWidth="1" />
          {linhas.map((l, i) => (
            <text
              key={l}
              textAnchor="middle"
              fontSize={tamanho}
              y={linhas.length > 1 ? -3 + i * 18 : tamanho * 0.36}
              letterSpacing="0.5"
            >
              {l}
            </text>
          ))}
        </g>
      </svg>
    </div>
  )
}
