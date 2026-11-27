import { instalar, useFormaInstalar } from '../instalar'

/** Convite para instalar o AntiGolpe como app (Android: botão; iPhone: instruções do Safari). */
export function InstalarApp() {
  const forma = useFormaInstalar()
  if (forma === 'instalado' || forma === 'indisponivel') return null

  return (
    <aside className="instalar" aria-label="Instalar o AntiGolpe">
      <img className="instalar__icone" src="/icons/icone-192.png" alt="" width={56} height={56} />
      <div className="instalar__texto">
        <strong>Tenha o AntiGolpe no celular</strong>
        {forma === 'botao' ? (
          <span>Instale como app: abre em tela cheia e o verificador funciona até sem internet.</span>
        ) : (
          <span>
            No Safari, toque em <b>Compartilhar</b> (o quadrado com a seta para cima) e depois em{' '}
            <b>Adicionar à Tela de Início</b>.
          </span>
        )}
      </div>
      {forma === 'botao' && (
        <button className="botao instalar__botao" onClick={() => void instalar()}>
          Instalar
        </button>
      )}
    </aside>
  )
}
