import { InstalarApp } from '../components/InstalarApp'

const GOLPES = [
  {
    nome: 'Falso parente ou amigo',
    isca: '“Oi mãe, troquei de número…”',
    como: 'O golpista usa a foto de alguém da sua família, diz que trocou de número e logo pede um Pix para uma “emergência”.',
    sinais: ['Número desconhecido com foto conhecida', 'Pedido de dinheiro com pressa', 'Conta de destino em nome de outra pessoa'],
    protecao: ['Ligue para o número antigo ou faça chamada de vídeo', 'Pergunte algo que só a pessoa saberia'],
  },
  {
    nome: 'Clonagem do WhatsApp',
    isca: '“Te mandei um código por engano…”',
    como: 'Pedem o código de 6 dígitos que chegou por SMS. Com ele, instalam o seu WhatsApp em outro celular e aplicam golpes nos seus contatos.',
    sinais: ['Qualquer pedido de código recebido por SMS', 'Desculpas de sorteio, pesquisa ou cadastro'],
    protecao: ['Nunca repasse códigos', 'Ative a confirmação em duas etapas: Configurações › Conta › Confirmação em duas etapas'],
  },
  {
    nome: 'Falsa central do banco',
    isca: '“Identificamos uma compra suspeita no seu cartão.”',
    como: 'Ligam ou mandam mensagem fingindo ser o banco. Pedem senha, mandam “motoboy” buscar o cartão ou pedem transferência para uma “conta segura”.',
    sinais: ['Pedido de senha, token ou cartão', '“Conta segura” para proteger seu dinheiro', 'Link para “regularizar” a conta'],
    protecao: ['Desligue e ligue você mesmo para o número no verso do cartão', 'Banco nunca busca cartão em casa nem pede transferência'],
  },
  {
    nome: 'Encomenda retida',
    isca: '“Pague a taxa para liberar seu pacote.”',
    como: 'Fingem ser os Correios ou uma transportadora e cobram uma taxa pequena, por Pix ou cartão, num site falso.',
    sinais: ['Valor baixo e prazo curto', 'Link encurtado ou com terminação estranha', 'Você nem estava esperando encomenda'],
    protecao: ['Rastreie só no site oficial (correios.com.br) ou no app da loja'],
  },
  {
    nome: 'Prêmios e valores a receber',
    isca: '“Você foi sorteado!” · “Você tem dinheiro esquecido.”',
    como: 'Prometem prêmio ou dinheiro esquecido e pedem dados pessoais ou uma “taxa de liberação”.',
    sinais: ['Sorteio do qual você não participou', 'Taxa para receber', 'Pedido de CPF e dados bancários'],
    protecao: ['Valores esquecidos só se consultam em valoresareceber.bcb.gov.br — e o Banco Central não manda links'],
  },
  {
    nome: 'Emprego fácil',
    isca: '“Ganhe R$ 300 por dia curtindo vídeos.”',
    como: 'Pagam pequenas quantias no começo para ganhar confiança e depois exigem um “investimento” para liberar ganhos maiores.',
    sinais: ['Muito dinheiro por pouco esforço', 'Contato por grupo de Telegram ou WhatsApp', 'Pedido de depósito para continuar'],
    protecao: ['Emprego de verdade não cobra para você trabalhar'],
  },
  {
    nome: 'Loja falsa e perfil falso',
    isca: '“Último dia de queima de estoque!”',
    como: 'Perfis no Instagram ou sites com preços muito abaixo do mercado recebem o Pix e nunca entregam.',
    sinais: ['Preço bom demais', 'Só aceita Pix', 'Perfil novo, comentários desativados'],
    protecao: ['Pesquise a loja no Reclame Aqui e confira o CNPJ', 'Prefira pagar com cartão, que permite contestação'],
  },
  {
    nome: 'Investimento milagroso',
    isca: '“Lucro garantido de 5% ao dia.”',
    como: 'Prometem rendimento alto e rápido, geralmente com criptomoedas. É pirâmide: quando param de entrar pessoas, o dinheiro some.',
    sinais: ['Lucro “garantido”', 'Bônus por indicar amigos', 'Pressão para entrar logo'],
    protecao: ['Consulte se a empresa é autorizada pela CVM (gov.br/cvm)'],
  },
]

const DADOS = [
  { t: 'Confirmação em duas etapas', d: 'Ative no WhatsApp, Instagram, e-mail e banco. Mesmo que roubem sua senha, não conseguem entrar.' },
  { t: 'Uma senha para cada lugar', d: 'Se um site vazar, o golpista não acessa os outros. Um gerenciador de senhas ajuda a lembrar.' },
  { t: 'Cuidado com fotos de documentos', d: 'Nunca mande foto de RG, CPF ou cartão por mensagem. Com elas, abrem contas e fazem empréstimos em seu nome.' },
  { t: 'Seus direitos pela LGPD', d: 'Você pode perguntar a qualquer empresa quais dados ela tem sobre você, e pedir correção ou exclusão.' },
  { t: 'Confira contas no seu nome', d: 'O Registrato, do Banco Central, mostra contas e empréstimos abertos com o seu CPF. É gratuito.' },
  { t: 'Desconfie da pressa', d: 'Quase todo golpe cria urgência. Parar cinco minutos para confirmar é a melhor proteção.' },
]

const EMERGENCIA = [
  { t: 'Ligue para o seu banco agora', d: 'Peça o bloqueio e, se foi Pix, a abertura do MED — Mecanismo Especial de Devolução. Quanto mais rápido, maior a chance de recuperar.' },
  { t: 'Guarde as provas', d: 'Prints da conversa, número do golpista, comprovantes e links. Não apague nada.' },
  { t: 'Registre um boletim de ocorrência', d: 'Pode ser feito pela delegacia online do seu estado, sem sair de casa.' },
  { t: 'Troque senhas e avise seus contatos', d: 'Se clonaram seu WhatsApp ou redes sociais, avise amigos e família para não caírem também.' },
  { t: 'Denuncie', d: 'Denuncie o número no próprio WhatsApp e o perfil na rede social. Celular roubado? Use o programa Celular Seguro, do gov.br.' },
]

export function Dicas() {
  return (
    <>
      <header className="cabecalho-pagina">
        <div>
          <p className="mono">Guia de bolso</p>
          <h1>Conheça o golpe antes que ele chegue.</h1>
          <p>Os golpes mais comuns no Brasil, os sinais que entregam cada um e o que fazer se algo der errado.</p>
        </div>
      </header>

      <InstalarApp />

      <div className="dicas">
        <section className="bloco bloco--largo">
          <div className="bloco__titulo">
            <span className="mono">A</span>
            <h2>Golpes mais comuns</h2>
          </div>
          {GOLPES.map((g, i) => (
            <details key={g.nome} className="golpe" name="golpe">
              <summary>
                <span className="golpe__num">{String(i + 1).padStart(2, '0')}</span>
                <span className="golpe__nome">
                  {g.nome}
                  <span className="golpe__isca">{g.isca}</span>
                </span>
                <span className="golpe__mais" aria-hidden="true" />
              </summary>
              <div className="golpe__corpo">
                <div>
                  <h3 className="mono">Como funciona</h3>
                  <p>{g.como}</p>
                </div>
                <div>
                  <h3 className="mono">Sinais</h3>
                  <ul>
                    {g.sinais.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mono">Como se proteger</h3>
                  <ul>
                    {g.protecao.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </details>
          ))}
        </section>

        <section className="bloco">
          <div className="bloco__titulo">
            <span className="mono">B</span>
            <h2>Proteja seus dados</h2>
          </div>
          <div className="cartoes">
            {DADOS.map((d, i) => (
              <div key={d.t} className="cartao">
                <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                <h3>{d.t}</h3>
                <p>{d.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bloco emergencia">
          <div className="bloco__titulo">
            <span className="mono">C</span>
            <h2>Caí num golpe. E agora?</h2>
          </div>
          <ol>
            {EMERGENCIA.map((e) => (
              <li key={e.t}>
                <div>
                  <strong>{e.t}</strong>
                  <span>{e.d}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  )
}
