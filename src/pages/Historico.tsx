import { useEffect, useState } from 'react'
import { compartilhar } from '../compartilhar'
import { Laudo } from '../components/Laudo'
import { Seta } from '../components/Tracos'
import { buscar, limpar, remover, useHistorico } from '../historico'
import { href } from '../router'

const ROTULO = { critico: 'Golpe', alto: 'Alto', medio: 'Médio', baixo: 'Baixo' }

function quando(ms: number) {
  const diff = Date.now() - ms
  const min = Math.round(diff / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `há ${h} h`
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(ms).replace('.', '')
}

function BotaoConfirmar({ rotulo, confirmar, aoConfirmar }: { rotulo: string; confirmar: string; aoConfirmar: () => void }) {
  const [armado, setArmado] = useState(false)
  useEffect(() => {
    if (!armado) return
    const t = setTimeout(() => setArmado(false), 3000)
    return () => clearTimeout(t)
  }, [armado])
  return (
    <button className="botao-perigo" data-confirmar={armado} onClick={() => (armado ? aoConfirmar() : setArmado(true))}>
      {armado ? confirmar : rotulo}
    </button>
  )
}

export function Historico() {
  const itens = useHistorico()
  const golpes = itens.filter((i) => i.resultado.nivel === 'critico' || i.resultado.nivel === 'alto').length

  return (
    <>
      <header className="cabecalho-pagina">
        <div>
          <p className="mono">Registro de análises</p>
          <h1>Histórico</h1>
          <p>
            {itens.length === 0
              ? 'Suas análises aparecem aqui. Elas ficam salvas só neste aparelho.'
              : `${itens.length} ${itens.length === 1 ? 'análise' : 'análises'} · ${golpes} com risco alto ou crítico. Salvas só neste aparelho.`}
          </p>
        </div>
        {itens.length > 0 && <BotaoConfirmar rotulo="Apagar tudo" confirmar="Toque de novo para apagar" aoConfirmar={limpar} />}
      </header>

      {itens.length === 0 ? (
        <div className="vazio-pagina">
          <strong>Nenhuma análise ainda</strong>
          Quando você examinar uma mensagem, o laudo fica guardado aqui para consultar depois.
          <br />
          <a href={href({ pagina: 'analisar' })}>Fazer a primeira análise</a>
        </div>
      ) : (
        <ul className="registros">
          {itens.map((i) => (
            <li key={i.id}>
              <a className="registro" href={href({ pagina: 'laudo', id: i.id })}>
                <span className="etiqueta" data-nivel={i.resultado.nivel}>
                  {ROTULO[i.resultado.nivel]} {i.resultado.pontuacao}
                </span>
                <span className="registro__texto">
                  <span className="registro__trecho">{i.conteudo}</span>
                  <span className="registro__meta mono">
                    Nº {String(i.numero).padStart(4, '0')} · {i.resultado.tipoEntrada} · {quando(i.data)}
                  </span>
                </span>
                <Seta className="registro__seta" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export function LaudoSalvo({ id, avisar }: { id: string; avisar: (m: string) => void }) {
  useHistorico() // atualiza se o item for removido
  const item = buscar(id)

  return (
    <>
      <a className="voltar" href={href({ pagina: 'historico' })}>
        <Seta className="botao__seta" volta />
        Histórico
      </a>
      {!item ? (
        <div className="vazio-pagina">
          <strong>Laudo não encontrado</strong>
          Ele pode ter sido apagado.
        </div>
      ) : (
        <div style={{ maxWidth: 820 }}>
          <Laudo
            resultado={item.resultado}
            numero={item.numero}
            data={item.data}
            conteudo={item.resultado.tipoEntrada === 'imagem' ? undefined : item.conteudo}
            acoes={
              <div className="acoes">
                <button className="botao botao--claro" onClick={() => compartilhar(item, avisar)}>
                  Avisar alguém
                </button>
                <a className="botao" href={href({ pagina: 'analisar' })} style={{ textDecoration: 'none' }}>
                  Nova análise
                </a>
              </div>
            }
          />
          <div className="laudo-pagina__acoes">
            <BotaoConfirmar
              rotulo="Apagar este laudo"
              confirmar="Toque de novo para apagar"
              aoConfirmar={() => {
                remover(item.id)
                location.hash = href({ pagina: 'historico' })
              }}
            />
          </div>
        </div>
      )}
    </>
  )
}
