import { useEffect, useId, useMemo, useState } from 'react'
import { dividirEmPedacos, encontrarTrechos } from '../engine/highlight'
import type { AnalysisResult, RiskLevel } from '../engine/types'
import { analisarUrl, dissecarUrl } from '../engine/url'
import { Carimbo } from './Carimbo'
import { Conferencias } from './Conferencias'
import { Visto } from './Tracos'

const VEREDITO: Record<RiskLevel, { rotulo: string; titulo: string }> = {
  critico: { rotulo: 'Risco crítico', titulo: 'Golpe quase certo.' },
  alto: { rotulo: 'Risco alto', titulo: 'Muito suspeito.' },
  medio: { rotulo: 'Risco médio', titulo: 'Desconfie.' },
  baixo: { rotulo: 'Risco baixo', titulo: 'Sem sinais de golpe.' },
}

const ZONAS: RiskLevel[] = ['baixo', 'medio', 'alto', 'critico']

export interface LaudoProps {
  resultado: AnalysisResult
  numero: number
  data: number
  /** Texto ou link analisado. */
  conteudo?: string
  /** Prévia do print (só existe logo após a análise; não vai para o histórico). */
  imagemUrl?: string
  acoes?: React.ReactNode
}

function formatarData(ms: number) {
  const d = new Date(ms)
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} · ${dois(d.getHours())}:${dois(d.getMinutes())}`
}

function Regua({ pontuacao, nivel }: { pontuacao: number; nivel: RiskLevel }) {
  const [pos, setPos] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setPos(pontuacao))
    return () => cancelAnimationFrame(id)
  }, [pontuacao])

  return (
    <div className="regua">
      <div className="regua__cabecalho">
        <span className="mono">Nível de risco</span>
        <span className="regua__pontos">
          {pontuacao}
          <small>/100</small>
        </span>
      </div>
      <div className="regua__trilho" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pontuacao} aria-label="Pontuação de risco">
        {ZONAS.map((z) => (
          <span key={z} className="regua__zona" data-ativa={z === nivel} />
        ))}
        <span className="regua__ponteiro" style={{ left: `${Math.max(0.8, Math.min(99.2, pos))}%` }} />
      </div>
      <div className="regua__marcas mono">
        <span>Baixo</span>
        <span>Médio</span>
        <span>Alto</span>
        <span>Crítico</span>
      </div>
    </div>
  )
}

function Peso({ peso }: { peso: number }) {
  const barras = peso >= 40 ? 3 : peso >= 20 ? 2 : 1
  return (
    <span className="peso" title={['', 'Sinal leve', 'Sinal moderado', 'Sinal forte'][barras]}>
      {[1, 2, 3].map((i) => (
        <i key={i} data-on={i <= barras} />
      ))}
    </span>
  )
}

function Transcricao({ texto, resultado }: { texto: string; resultado: AnalysisResult }) {
  const pedacos = useMemo(() => dividirEmPedacos(texto, encontrarTrechos(texto, resultado.sinais)), [texto, resultado])
  const ordem = pedacos.map((p, k) => (p.motivo ? pedacos.slice(0, k).filter((x) => x.motivo).length : -1))
  const marcados = ordem.filter((o) => o >= 0).length
  return (
    <>
      <p className="transcricao">
        {pedacos.map((p, k) =>
          p.motivo ? (
            <mark key={k} className="destaque" title={p.motivo} style={{ '--i': ordem[k] } as React.CSSProperties}>
              {p.texto}
            </mark>
          ) : (
            <span key={k}>{p.texto}</span>
          ),
        )}
      </p>
      {marcados > 0 && (
        <p className="transcricao__legenda">
          <i aria-hidden="true" />
          {marcados === 1 ? '1 trecho suspeito marcado' : `${marcados} trechos suspeitos marcados`}
          <span className="sr-only">. Passe o mouse ou toque para ver o motivo.</span>
        </p>
      )}
    </>
  )
}

function LinkReal({ link }: { link: string }) {
  const d = dissecarUrl(link)
  if (!d) return <p className="link-real">{link}</p>
  const imita = analisarUrl(link).some((s) => s.id === 'url-imitacao-marca' || s.id === 'url-arroba' || s.id === 'url-homografo')
  const h = d.homografo
  const estrangeiras = h?.letras.filter((l) => l.alfabeto) ?? []
  return (
    <>
      <p className="link-real">
        <span className="link-real__parte">{d.protocolo}</span>
        {d.disfarce && <span className="link-real__disfarce">{d.disfarce}</span>}
        <span className="link-real__parte">{d.antes}</span>
        <span className="link-real__dominio">{d.dominio}</span>
        <span className="link-real__parte">{d.depois}</span>
      </p>

      {h && (
        <div className="homografo">
          <div className="homografo__linha">
            <span className="mono">Como você vê</span>
            <span className="homografo__dominio">
              {h.letras.map((l, i) =>
                l.alfabeto ? (
                  <mark key={i} className="homografo__letra" title={`Letra do alfabeto ${l.alfabeto}`}>
                    {l.letra}
                  </mark>
                ) : (
                  <span key={i}>{l.letra}</span>
                ),
              )}
            </span>
          </div>
          <div className="homografo__linha">
            <span className="mono">Como o computador lê</span>
            <span className="homografo__dominio homografo__dominio--real">{h.computador}</span>
          </div>
          <ul className="homografo__lista">
            {estrangeiras.map((l, i) => (
              <li key={i}>
                <b>{l.letra}</b> é uma letra do alfabeto {l.alfabeto}
                {l.imita ? (
                  <>
                    , feita para parecer o <b>{l.imita}</b> comum
                  </>
                ) : null}
                .
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="link-real__explica">
        {h ? (
          <>
            Este endereço <strong>não é</strong> o site que parece: as letras marcadas vêm de outro alfabeto, então o
            computador o trata como um site totalmente diferente.
          </>
        ) : (
          <>
            Quem controla este site é <strong>{d.dominio}</strong>
            {imita ? ' — e não a empresa que o endereço tenta lembrar.' : '. O resto do endereço pode ser escolhido livremente por quem criou o link.'}
          </>
        )}
      </p>
    </>
  )
}

export function Laudo({ resultado, numero, data, conteudo, imagemUrl, acoes }: LaudoProps) {
  const idVeredito = useId()
  const v = VEREDITO[resultado.nivel]
  const temConteudo = Boolean(conteudo || imagemUrl || resultado.qrCode || resultado.achados)
  const n = (base: number) => String(base + (temConteudo ? 1 : 0)).padStart(2, '0')

  useEffect(() => {
    if (resultado.nivel === 'critico' && 'vibrate' in navigator) navigator.vibrate?.([18, 40, 30])
  }, [resultado])

  return (
    <article className="laudo" data-nivel={resultado.nivel} aria-labelledby={idVeredito}>
      <div className="laudo__faixa mono">
        <span>Laudo nº {String(numero).padStart(4, '0')}</span>
        <span>{formatarData(data)}</span>
      </div>

      <header className="laudo__topo">
        <div className="laudo__cabeca">
          <p className="laudo__rotulo mono">{v.rotulo}</p>
          <h2 id={idVeredito} className="laudo__veredito">
            {v.titulo}
          </h2>
          {resultado.tipoGolpe && <p className="laudo__tipo">{resultado.tipoGolpe}</p>}
        </div>
        <p className="laudo__resumo">{resultado.resumo}</p>
        <Carimbo nivel={resultado.nivel} numero={numero} />
      </header>

      <Regua pontuacao={resultado.pontuacao} nivel={resultado.nivel} />

      {temConteudo && (
        <section className="secao">
          <h3 className="secao__titulo mono">
            <span>01</span>
            <b>{resultado.tipoEntrada === 'link' ? 'Para onde o link leva' : resultado.tipoEntrada === 'imagem' ? 'Print analisado' : 'Mensagem analisada'}</b>
          </h3>
          {resultado.tipoEntrada === 'link' && conteudo ? (
            <LinkReal link={conteudo} />
          ) : imagemUrl ? (
            <img className="miniatura" src={imagemUrl} alt="Print enviado para análise" />
          ) : conteudo ? (
            <Transcricao texto={conteudo} resultado={resultado} />
          ) : null}
          <Conferencias resultado={resultado} />
          {resultado.listaGoogle && resultado.listaGoogle !== 'indisponivel' && (
            <p className="lista-google" data-estado={resultado.listaGoogle}>
              <span className="lista-google__ponto" aria-hidden="true" />
              <span>
                <span className="mono">Lista de sites perigosos do Google</span>
                <b>{resultado.listaGoogle === 'encontrado' ? 'Consta como perigoso' : 'Não consta'}</b>
                {resultado.listaGoogle === 'limpo' && (
                  <small>Não estar na lista não garante segurança: golpes novos levam um tempo para serem denunciados.</small>
                )}
              </span>
            </p>
          )}
        </section>
      )}

      <section className="secao">
        <h3 className="secao__titulo mono">
          <span>{n(1)}</span>
          <b>Sinais encontrados</b>
          <span>({resultado.sinais.length})</span>
        </h3>
        {resultado.sinais.length === 0 ? (
          <p className="sem-sinais">Nenhum sinal típico de golpe foi encontrado neste conteúdo.</p>
        ) : (
          <ol className="sinais">
            {resultado.sinais.map((s, i) => (
              <li key={s.id + i} className="sinal" style={{ '--i': i } as React.CSSProperties}>
                <span className="sinal__num">{String(i + 1).padStart(2, '0')}</span>
                <span className="sinal__titulo">
                  {s.titulo}
                  <Peso peso={s.peso} />
                </span>
                <p className="sinal__descricao">{s.descricao}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {resultado.recomendacoes.length > 0 && (
        <section className="secao">
          <h3 className="secao__titulo mono">
            <span>{n(2)}</span>
            <b>O que fazer agora</b>
          </h3>
          <ul className="tarefas">
            {resultado.recomendacoes.map((r) => (
              <li key={r}>
                <label className="tarefa">
                  <input type="checkbox" />
                  <span className="tarefa__caixa">
                    <Visto />
                  </span>
                  <span className="tarefa__texto">{r}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="laudo__rodape">
        <p className="origem mono" data-origem={resultado.origem}>
          <span className="origem__ponto" aria-hidden="true" />
          {resultado.origem === 'ia' ? 'Examinado por inteligência artificial' : 'Examinado pelo verificador local'}
        </p>
        {acoes}
      </footer>
    </article>
  )
}

