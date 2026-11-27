import { useState } from 'react'
import { Seta, Visto } from '../components/Tracos'
import { mensagemFinal, PERGUNTAS } from '../quiz'
import { href } from '../router'

type Resposta = { escolheuGolpe: boolean; acertou: boolean }

export function Quiz({ avisar }: { avisar: (m: string) => void }) {
  const [indice, setIndice] = useState(0)
  const [respostas, setRespostas] = useState<Resposta[]>([])
  const total = PERGUNTAS.length
  const terminou = respostas.length === total && indice >= total
  const p = PERGUNTAS[Math.min(indice, total - 1)]
  const atual = respostas[indice]
  const acertos = respostas.filter((r) => r.acertou).length

  function responder(escolheuGolpe: boolean) {
    if (atual) return
    const acertou = escolheuGolpe === p.golpe
    setRespostas([...respostas, { escolheuGolpe, acertou }])
    if ('vibrate' in navigator) navigator.vibrate?.(acertou ? 15 : [30, 40, 30])
    // No celular a explicação aparece abaixo da mensagem: rola até ela.
    setTimeout(() => document.querySelector('.quiz__resposta')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80)
  }

  function proxima() {
    setIndice(indice + 1)
    requestAnimationFrame(() => document.querySelector('.quiz')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function recomecar() {
    setIndice(0)
    setRespostas([])
  }

  async function desafiar() {
    const texto = `Fiz ${acertos}/${total} no quiz "Golpe ou não?" do AntiGolpe. Consegue fazer melhor? ${location.origin}/#/quiz`
    try {
      if (navigator.share) await navigator.share({ title: 'AntiGolpe — Golpe ou não?', text: texto })
      else {
        await navigator.clipboard.writeText(texto)
        avisar('Desafio copiado — cole no WhatsApp')
      }
    } catch {
      /* cancelado */
    }
  }

  return (
    <div className="quiz">
      <header className="cabecalho-pagina">
        <div>
          <p className="mono">Treino rápido · {total} mensagens</p>
          <h1>Golpe ou não?</h1>
          <p>Leia cada mensagem e decida. Nem tudo é golpe — saber reconhecer o que é legítimo também protege.</p>
        </div>
      </header>

      <ol className="quiz__progresso" aria-label={`Pergunta ${Math.min(indice + 1, total)} de ${total}`}>
        {PERGUNTAS.map((_, i) => (
          <li key={i} data-estado={respostas[i] ? (respostas[i].acertou ? 'certo' : 'errado') : i === indice ? 'atual' : 'depois'} />
        ))}
      </ol>

      {terminou ? (
        <section className="quiz__final" aria-live="polite">
          <p className="mono">Resultado</p>
          <p className="quiz__placar">
            {acertos}
            <small>/{total}</small>
          </p>
          <h2>{mensagemFinal(acertos, total).titulo}</h2>
          <p>{mensagemFinal(acertos, total).texto}</p>
          <div className="acoes">
            <button className="botao botao--claro" onClick={desafiar}>
              Desafiar alguém
            </button>
            <button className="botao" onClick={recomecar}>
              Jogar de novo
            </button>
          </div>
          <a className="quiz__link" href={href({ pagina: 'dicas' })}>
            Ver o guia de golpes
          </a>
        </section>
      ) : (
        <section className="quiz__cartao" key={indice}>
          <div className="quiz__celular">
            <div className="quiz__cabeca">
              <span className="mono">{p.canal}</span>
              <span className="quiz__remetente">{p.remetente}</span>
            </div>
            <p className="quiz__balao">{p.mensagem}</p>
          </div>

          {!atual ? (
            <div className="quiz__opcoes">
              <button className="botao quiz__golpe" onClick={() => responder(true)}>
                É golpe
              </button>
              <button className="botao botao--claro" onClick={() => responder(false)}>
                Parece legítima
              </button>
            </div>
          ) : (
            <div className="quiz__resposta" data-acertou={atual.acertou} data-golpe={p.golpe} aria-live="polite">
              <div className="quiz__veredito">
                <span className="quiz__selo">{p.golpe ? 'Golpe' : 'Legítima'}</span>
                <strong>{atual.acertou ? 'Você acertou!' : 'Não foi dessa vez.'}</strong>
              </div>
              <p>{p.explicacao}</p>
              <ul className="quiz__pistas">
                {p.pistas.map((pista) => (
                  <li key={pista}>
                    <span className="quiz__marca">
                      <Visto />
                    </span>
                    {pista}
                  </li>
                ))}
              </ul>
              <button className="botao" onClick={proxima}>
                {indice + 1 < total ? 'Próxima mensagem' : 'Ver resultado'}
                <Seta />
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
