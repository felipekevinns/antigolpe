import type { BoletoInfo } from '../engine/boleto'
import type { PixInfo, TipoChave } from '../engine/pix'
import type { AnalysisResult } from '../engine/types'

const real = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const data = (iso: string) => iso.split('-').reverse().join('/')

const TIPO_CHAVE: Record<TipoChave, string> = {
  cpf: 'CPF (pessoa física)',
  cnpj: 'CNPJ (empresa)',
  email: 'E-mail',
  telefone: 'Telefone',
  aleatoria: 'Chave aleatória',
  desconhecida: 'Não identificada',
}

function Linha({ rotulo, children, destaque, largo }: { rotulo: string; children: React.ReactNode; destaque?: boolean; largo?: boolean }) {
  return (
    <div className="ficha-dado" data-destaque={destaque} data-largo={largo}>
      <dt className="mono">{rotulo}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function CartaoPix({ pix }: { pix: PixInfo }) {
  return (
    <div className="conferencia" data-ok={pix.valido}>
      <div className="conferencia__topo">
        <span className="mono">Pix copia e cola</span>
        <span className="conferencia__selo">{pix.valido ? 'Código íntegro' : 'Código alterado'}</span>
      </div>
      <dl className="conferencia__dados">
        <Linha rotulo="O dinheiro vai para" destaque>
          {pix.recebedor ?? 'Não informado'}
        </Linha>
        {pix.cidade && <Linha rotulo="Cidade">{pix.cidade}</Linha>}
        <Linha rotulo="Valor">{pix.valor ? real(pix.valor) : 'Em aberto (quem paga digita)'}</Linha>
        {pix.chave && (
          <Linha rotulo="Chave" largo>
            <span className="conferencia__chave">{pix.chave}</span>
            {pix.tipoChave && <small> · {TIPO_CHAVE[pix.tipoChave]}</small>}
          </Linha>
        )}
      </dl>
      <p className="conferencia__nota">
        {pix.dinamico
          ? 'É um Pix de cobrança: o nome final aparece no app do banco antes de confirmar. Confira se é a empresa que você espera.'
          : 'Antes de confirmar qualquer Pix, o app do banco mostra o nome de quem recebe. Se não for quem você espera, pare.'}
      </p>
    </div>
  )
}

function CartaoBoleto({ boleto }: { boleto: BoletoInfo }) {
  return (
    <div className="conferencia" data-ok={boleto.valido}>
      <div className="conferencia__topo">
        <span className="mono">{boleto.tipo === 'bancario' ? 'Boleto bancário' : 'Conta / tributo'}</span>
        <span className="conferencia__selo">{boleto.valido ? 'Números conferem' : 'Números não conferem'}</span>
      </div>
      <dl className="conferencia__dados">
        {boleto.banco && (
          <Linha rotulo="Banco emissor" destaque>
            {boleto.banco.nome} <small>({boleto.banco.codigo})</small>
          </Linha>
        )}
        {boleto.segmento && (
          <Linha rotulo="Tipo de conta" destaque>
            {boleto.segmento}
          </Linha>
        )}
        <Linha rotulo="Valor">{boleto.valor ? real(boleto.valor) : 'Não informado na linha'}</Linha>
        {boleto.vencimento && <Linha rotulo="Vencimento">{data(boleto.vencimento)}</Linha>}
      </dl>
      <p className="conferencia__nota">
        {boleto.valido
          ? 'Os números são válidos, mas isso não prova que o boleto é da empresa. No app do banco, confira o nome do beneficiário antes de pagar.'
          : 'Os dígitos de verificação não batem: o boleto pode ter sido adulterado. Emita a segunda via no site ou app oficial.'}
      </p>
    </div>
  )
}

/** Cartões com as conferências automáticas (Pix, boleto, QR Code). */
export function Conferencias({ resultado }: { resultado: AnalysisResult }) {
  const a = resultado.achados
  const pix = a?.pix ?? []
  const boletos = a?.boletos ?? []
  if (!resultado.qrCode && pix.length === 0 && boletos.length === 0) return null

  return (
    <div className="conferencias">
      {resultado.qrCode && (
        <div className="conferencia conferencia--qr">
          <div className="conferencia__topo">
            <span className="mono">QR Code encontrado no print</span>
          </div>
          <p className="conferencia__qr">{resultado.qrCode.length > 160 ? resultado.qrCode.slice(0, 160) + '…' : resultado.qrCode}</p>
          <p className="conferencia__nota">Lemos o QR Code da imagem sem abri-lo. O que ele contém foi analisado junto com o print.</p>
        </div>
      )}
      {pix.map((p) => (
        <CartaoPix key={p.codigo} pix={p} />
      ))}
      {boletos.map((b) => (
        <CartaoBoleto key={b.linha} boleto={b} />
      ))}
    </div>
  )
}
