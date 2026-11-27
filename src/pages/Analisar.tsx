import { useCallback, useEffect, useRef, useState } from 'react'
import { analisarComIA, type Entrada } from '../ai/gemini'
import { analisar } from '../analyze'
import { consultarSafeBrowsing } from '../safebrowsing'
import { compartilhar } from '../compartilhar'
import { Laudo } from '../components/Laudo'
import { Seta, Visto } from '../components/Tracos'
import type { AnalysisResult } from '../engine/types'
import { EXEMPLOS_LINK, EXEMPLOS_TEXTO, type Exemplo } from '../exemplos'
import { adicionar, type ItemHistorico } from '../historico'
import { prepararImagem, type ImagemPreparada } from '../imagem'

type Modo = 'texto' | 'imagem' | 'link'

const MODOS: { id: Modo; nome: string; dica: string }[] = [
  { id: 'texto', nome: 'Mensagem', dica: 'WhatsApp, SMS' },
  { id: 'imagem', nome: 'Print', dica: 'Da galeria' },
  { id: 'link', nome: 'Link', dica: 'Endereço' },
]

const LIMITE_TEXTO = 4000


type Estado =
  | { fase: 'ocioso' }
  | { fase: 'analisando'; entrada: Entrada; previa?: string }
  | { fase: 'pronto'; item: ItemHistorico; imagemUrl?: string }

function Examinando({ entrada, previa }: { entrada: Entrada; previa?: string }) {
  const etapas =
    entrada.tipo === 'link'
      ? ['Separando o endereço', 'Comparando com sites oficiais', 'Consultando a inteligência artificial']
      : entrada.tipo === 'imagem'
        ? ['Lendo o print', 'Procurando pedidos, links e valores', 'Comparando com golpes conhecidos']
        : ['Lendo a mensagem', 'Procurando pedidos, links e valores', 'Comparando com golpes conhecidos']
  const [passo, setPasso] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setPasso((p) => Math.min(p + 1, etapas.length - 1)), 1100)
    return () => clearInterval(t)
  }, [etapas.length])

  const amostra = entrada.tipo === 'texto' ? entrada.texto : entrada.tipo === 'link' ? entrada.link : null

  return (
    <div className="examinando" role="status" aria-live="polite">
      <p className="mono">Examinando…</p>
      <div className="examinando__amostra" aria-hidden="true">
        {previa ? <img src={previa} alt="" /> : amostra}
        <span className="examinando__linha" />
      </div>
      <ol className="etapas">
        {etapas.map((e, i) => (
          <li key={e} data-estado={i < passo ? 'feito' : i === passo ? 'agora' : 'depois'}>
            <span className="etapas__marca">{i < passo && <Visto />}</span>
            {e}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Vazio() {
  return (
    <div className="vazio">
      <p className="mono" style={{ color: 'var(--tinta-3)' }}>
        Laudo — aguardando material
      </p>
      <h2 className="vazio__titulo">Como funciona</h2>
      <ol className="passos">
        <li>
          <span className="passos__num">01</span>
          <div>
            <strong>Cole o que você recebeu</strong>
            <span>Mensagem, print da conversa ou o link suspeito.</span>
          </div>
        </li>
        <li>
          <span className="passos__num">02</span>
          <div>
            <strong>A gente examina</strong>
            <span>Inteligência artificial e um verificador próprio procuram os sinais que os golpistas deixam.</span>
          </div>
        </li>
        <li>
          <span className="passos__num">03</span>
          <div>
            <strong>Você decide com calma</strong>
            <span>Veja o nível de risco, os trechos suspeitos marcados e o que fazer agora.</span>
          </div>
        </li>
      </ol>
    </div>
  )
}

export function Analisar({ avisar }: { avisar: (msg: string) => void }) {
  const [modo, setModo] = useState<Modo>('texto')
  const [texto, setTexto] = useState('')
  const [link, setLink] = useState('')
  const [imagem, setImagem] = useState<ImagemPreparada | null>(null)
  const [arrastando, setArrastando] = useState(false)
  /** O print está sendo comprimido e lido (QR Code): o botão espera terminar. */
  const [preparando, setPreparando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [estado, setEstado] = useState<Estado>({ fase: 'ocioso' })
  const painelRef = useRef<HTMLDivElement>(null)
  const arquivoRef = useRef<HTMLInputElement>(null)
  const textoRef = useRef<HTMLTextAreaElement>(null)

  const receberImagem = useCallback(async (arquivo: File | undefined | null) => {
    if (!arquivo) return
    setErro(null)
    setModo('imagem')
    setPreparando(true)
    try {
      setImagem(await prepararImagem(arquivo))
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setPreparando(false)
    }
  }, [])

  // Ctrl+V de imagem em qualquer lugar da página
  useEffect(() => {
    const aoColar = (e: ClipboardEvent) => {
      const arquivo = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
      if (arquivo) {
        e.preventDefault()
        void receberImagem(arquivo)
      }
    }
    window.addEventListener('paste', aoColar)
    return () => window.removeEventListener('paste', aoColar)
  }, [receberImagem])

  const rolarParaPainel = () => {
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 979px)').matches) {
        painelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        // No computador o layout muda de forma ao analisar: volta ao topo para o laudo aparecer inteiro.
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    })
  }

  async function examinar() {
    setErro(null)
    let entrada: Entrada
    let conteudo: string
    if (modo === 'texto') {
      if (texto.trim().length < 4) return setErro('Cole a mensagem que você recebeu.')
      entrada = { tipo: 'texto', texto: texto.trim() }
      conteudo = texto.trim()
    } else if (modo === 'link') {
      if (!link.trim()) return setErro('Cole o link que você recebeu.')
      entrada = { tipo: 'link', link: link.trim() }
      conteudo = link.trim()
    } else {
      if (!imagem) return setErro('Escolha ou cole um print da conversa.')
      // O conteúdo do QR Code (se houver) vai como texto: as regras, o leitor de Pix e o Google também o examinam.
      entrada = { tipo: 'imagem', base64: imagem.base64, mimeType: imagem.mimeType, texto: imagem.qrCode }
      conteudo = ''
    }

    setEstado({ fase: 'analisando', entrada, previa: imagem && modo === 'imagem' ? imagem.previewUrl : undefined })
    rolarParaPainel()

    const inicio = Date.now()
    let resultado: AnalysisResult
    try {
      resultado = await analisar(entrada, analisarComIA, consultarSafeBrowsing)
      if (entrada.tipo === 'imagem' && entrada.texto) resultado = { ...resultado, qrCode: entrada.texto }
    } catch (e) {
      setEstado({ fase: 'ocioso' })
      setErro((e as Error).message)
      return
    }
    // Tempo mínimo para a animação de exame ser percebida (fica natural, não "pisca").
    const espera = Math.max(0, 1400 - (Date.now() - inicio))
    await new Promise((r) => setTimeout(r, espera))

    const item = adicionar(conteudo || 'Print de conversa', resultado)
    setEstado({ fase: 'pronto', item, imagemUrl: modo === 'imagem' ? imagem?.previewUrl : undefined })
    rolarParaPainel()
  }

  function novaAnalise() {
    setEstado({ fase: 'ocioso' })
    setTexto('')
    setLink('')
    setImagem(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setTimeout(() => textoRef.current?.focus(), 300)
  }

  async function colar() {
    try {
      const t = await navigator.clipboard.readText()
      if (!t) return avisar('Nada para colar')
      if (modo === 'link') setLink(t.trim())
      else setTexto(t.slice(0, LIMITE_TEXTO))
    } catch {
      avisar('Toque e segure no campo para colar')
    }
  }

  function usarExemplo(ex: Exemplo) {
    setErro(null)
    if (modo === 'link') setLink(ex.valor)
    else {
      setModo('texto')
      setTexto(ex.valor)
    }
  }

  const indice = MODOS.findIndex((m) => m.id === modo)
  const analisando = estado.fase === 'analisando'
  const exemplos = modo === 'link' ? EXEMPLOS_LINK : EXEMPLOS_TEXTO

  return (
    <div className="analisar" data-fase={estado.fase}>
      <div className="coluna-entrada">
        <div className="chamada">
          <p className="chamada__selo mono">Verificador de golpes</p>
          <h1 className="chamada__titulo">
            Recebeu algo <em>estranho?</em> <span className="marca">Examine antes</span> de clicar.
          </h1>
          <p className="chamada__texto">
            Cole a mensagem, envie o print ou o link. Em segundos você vê o nível de risco e exatamente o que parece golpe.
          </p>
        </div>

        <div className="ficha">
          <div className="abas" role="tablist" aria-label="O que você quer examinar">
            <span className="abas__marcador" data-pos={indice} style={{ transform: `translateX(${indice * 100}%)` }} />
            {MODOS.map((m) => (
              <button
                key={m.id}
                role="tab"
                id={`aba-${m.id}`}
                aria-selected={modo === m.id}
                aria-controls="ficha-corpo"
                className="aba"
                onClick={() => {
                  setModo(m.id)
                  setErro(null)
                }}
              >
                {m.nome}
                <span className="mono">{m.dica}</span>
              </button>
            ))}
          </div>

          <div className="ficha__corpo" id="ficha-corpo" role="tabpanel" aria-labelledby={`aba-${modo}`}>
            {modo === 'texto' && (
              <div className="campo">
                <label className="campo__rotulo" htmlFor="texto">
                  <span className="mono">Mensagem recebida</span>
                  <span className="mono" aria-live="off">
                    {texto.length}/{LIMITE_TEXTO}
                  </span>
                </label>
                <textarea
                  id="texto"
                  ref={textoRef}
                  className="area-texto"
                  value={texto}
                  maxLength={LIMITE_TEXTO}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder="Cole aqui a mensagem do WhatsApp, SMS, Instagram ou e-mail…"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void examinar()
                  }}
                />
              </div>
            )}

            {modo === 'link' && (
              <div className="campo">
                <label className="campo__rotulo mono" htmlFor="link">
                  Link recebido
                </label>
                <input
                  id="link"
                  className="entrada-link"
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void examinar()
                  }}
                  placeholder="ex.: bit.ly/abc ou site-estranho.com"
                />
              </div>
            )}

            {modo === 'imagem' &&
              (imagem ? (
                <div className="previa">
                  <img src={imagem.previewUrl} alt="Prévia do print escolhido" />
                  <div>
                    <p className="mono" style={{ color: 'var(--tinta-3)' }}>
                      Print pronto
                    </p>
                    <p className="previa__nome">{imagem.nome}</p>
                    {imagem.qrCode && <p className="previa__qr mono">QR Code detectado</p>}
                    <div className="ferramentas" style={{ marginTop: 10 }}>
                      <button className="botao-leve" onClick={() => arquivoRef.current?.click()}>
                        Trocar
                      </button>
                      <button className="botao-leve" onClick={() => setImagem(null)}>
                        Remover
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className="soltar"
                  role="button"
                  tabIndex={0}
                  data-arrastando={arrastando}
                  onClick={() => arquivoRef.current?.click()}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && arquivoRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setArrastando(true)
                  }}
                  onDragLeave={() => setArrastando(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setArrastando(false)
                    void receberImagem(e.dataTransfer.files[0])
                  }}
                >
                  <span className="soltar__canto" />
                  <span className="soltar__canto" />
                  <span className="soltar__canto" />
                  <span className="soltar__canto" />
                  <div>
                    <p className="soltar__titulo">
                      <span className="soltar__dica--celular">Toque para escolher o print</span>
                      <span className="soltar__dica--desktop">Arraste o print para cá</span>
                    </p>
                    <p className="soltar__dica soltar__dica--celular">Da galeria ou tire uma foto da tela</p>
                    <p className="soltar__dica soltar__dica--desktop">ou clique para escolher · Ctrl+V para colar</p>
                  </div>
                </div>
              ))}
            <input
              ref={arquivoRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void receberImagem(e.target.files?.[0])
                e.target.value = ''
              }}
            />

            {modo !== 'imagem' && (
              <div className="ferramentas">
                <button className="botao-leve" onClick={colar}>
                  Colar
                </button>
                {(modo === 'texto' ? texto : link) && (
                  <button className="botao-leve" onClick={() => (modo === 'texto' ? setTexto('') : setLink(''))}>
                    Limpar
                  </button>
                )}
              </div>
            )}

            {erro && (
              <p className="erro" role="alert">
                {erro}
              </p>
            )}

            <button className="botao" onClick={examinar} disabled={analisando || (modo === 'imagem' && preparando)}>
              {analisando
                ? 'Examinando…'
                : modo === 'imagem' && preparando
                  ? 'Lendo o print…'
                  : modo === 'link'
                    ? 'Examinar link'
                    : modo === 'imagem'
                      ? 'Examinar print'
                      : 'Examinar mensagem'}
              {!analisando && !(modo === 'imagem' && preparando) && <Seta />}
            </button>

            <p className="aviso-privacidade">
              Apague senhas, CPF e números de cartão antes de enviar. Prints não ficam salvos; o histórico fica só neste aparelho.
            </p>
          </div>

          {modo !== 'imagem' && (
            <div className="exemplos">
              <p className="exemplos__titulo mono">Sem nada em mãos? Teste com um exemplo</p>
              <div className="exemplos__lista">
                {exemplos.map((ex) => (
                  <button key={ex.rotulo} className="ficha-exemplo" onClick={() => usarExemplo(ex)}>
                    {ex.rotulo}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="painel" ref={painelRef} style={{ scrollMarginTop: 72 }}>
        {estado.fase === 'ocioso' && <Vazio />}
        {estado.fase === 'analisando' && <Examinando entrada={estado.entrada} previa={estado.previa} />}
        {estado.fase === 'pronto' && (
          <Laudo
            key={estado.item.id}
            resultado={estado.item.resultado}
            numero={estado.item.numero}
            data={estado.item.data}
            conteudo={estado.item.resultado.tipoEntrada === 'imagem' ? undefined : estado.item.conteudo}
            imagemUrl={estado.imagemUrl}
            acoes={
              <div className="acoes">
                <button className="botao botao--claro" onClick={() => compartilhar(estado.item, avisar)}>
                  Avisar alguém
                </button>
                <button className="botao" onClick={novaAnalise}>
                  Nova análise
                </button>
              </div>
            }
          />
        )}
      </div>
    </div>
  )
}
