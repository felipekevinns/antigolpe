import { useCallback, useEffect, useState } from 'react'
import { useHistorico } from './historico'
import { Analisar } from './pages/Analisar'
import { Dicas } from './pages/Dicas'
import { Historico, LaudoSalvo } from './pages/Historico'
import { Quiz } from './pages/Quiz'
import { href, useRota, type Rota } from './router'

const LINKS: { rota: Rota; nome: string; indice: string }[] = [
  { rota: { pagina: 'analisar' }, nome: 'Analisar', indice: '01' },
  { rota: { pagina: 'historico' }, nome: 'Histórico', indice: '02' },
  { rota: { pagina: 'dicas' }, nome: 'Dicas', indice: '03' },
  { rota: { pagina: 'quiz' }, nome: 'Quiz', indice: '04' },
]

export default function App() {
  const rota = useRota()
  const historico = useHistorico()
  const [aviso, setAviso] = useState<string | null>(null)

  const avisar = useCallback((msg: string) => setAviso(msg), [])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 2600)
    return () => clearTimeout(t)
  }, [aviso])

  const ativa = rota.pagina === 'laudo' ? 'historico' : rota.pagina

  return (
    <div className="app">
      <header className="topo">
        <div className="topo__dentro">
          <a className="logo" href={href({ pagina: 'analisar' })} aria-label="AntiGolpe — início">
            <span className="logo__anti">Anti</span>
            <span className="logo__golpe">Golpe</span>
          </a>
          <span className="topo__meta mono">Verificador de mensagens, prints e links</span>
          <nav className="nav" aria-label="Principal">
            {LINKS.map((l) => (
              <a key={l.nome} className="nav__item" href={href(l.rota)} aria-current={ativa === l.rota.pagina ? 'page' : undefined}>
                <span className="nav__indice">{l.indice}</span>
                {l.nome}
                {l.rota.pagina === 'historico' && historico.length > 0 && <span className="nav__contador">{historico.length}</span>}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="conteudo">
        {/* Analisar fica sempre montado para não perder o que foi digitado ao trocar de aba */}
        <div hidden={rota.pagina !== 'analisar'}>
          <Analisar avisar={avisar} />
        </div>
        {rota.pagina === 'historico' && <Historico />}
        {rota.pagina === 'laudo' && <LaudoSalvo id={rota.id} avisar={avisar} />}
        {rota.pagina === 'dicas' && <Dicas />}
        {rota.pagina === 'quiz' && <Quiz avisar={avisar} />}
      </main>

      <footer className="rodape">
        <span>AntiGolpe — projeto acadêmico de conscientização sobre fraudes digitais.</span>
        <span>A análise é uma orientação. Na dúvida, confirme direto com a pessoa ou instituição.</span>
      </footer>

      {aviso && (
        <div className="aviso-toast" role="status">
          {aviso}
        </div>
      )}
    </div>
  )
}
