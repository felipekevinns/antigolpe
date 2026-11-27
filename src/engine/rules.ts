import { extrairAchados, sinaisDosAchados } from './achados'
import { extrairUrls, normalizar } from './normalize'
import type { AnalysisResult, InputType, RiskLevel, Signal } from './types'
import { analisarUrl, parseUrl } from './url'

interface RegraTexto {
  id: string
  titulo: string
  descricao: string
  peso: number
  /** Padrões testados contra o texto normalizado (minúsculo, sem acento). */
  padroes: RegExp[]
}

export const REGRAS: RegraTexto[] = [
  {
    id: 'urgencia',
    titulo: 'Pressão e urgência',
    descricao: 'A mensagem tenta apressar você ("agora", "hoje", "última chance"). Golpistas querem que você aja sem pensar.',
    peso: 15,
    padroes: [
      /\burgente\b/, /\bimediatamente\b/, /\bultimas? (horas?|chance|oportunidade)\b/,
      /\b(ainda|apenas|so|somente) hoje\b/, /\bate hoje\b/, /\bem ate \d+ ?(h|horas?|min)/, /\bexpira\b/,
      /\bprazo (final|encerra|termina)/, /\bnao perca\b/, /\bagora mesmo\b/, /\bsera (cancelad|bloquead|suspens|encerrad)/,
    ],
  },
  {
    id: 'conta-bloqueada',
    titulo: 'Ameaça de bloqueio ou problema na conta',
    descricao: 'Avisos de conta, cartão ou CPF bloqueado são a isca mais comum para levar você a um site falso.',
    peso: 25,
    padroes: [
      /\b(conta|cartao|cpf|acesso|chave pix|whatsapp) (foi |sera |esta )?(bloquead|suspens|desativad|cancelad|restrit)/,
      /\bcompra suspeita\b/, /\btransacao (suspeita|nao reconhecida)\b/, /\batualiz(e|ar) (seus|os) dados\b/,
      /\bregulariz(e|ar)\b/, /\bevitar o bloqueio\b/, /\bacesso incomum\b/,
    ],
  },
  {
    id: 'pedido-pix',
    titulo: 'Pedido de Pix ou pagamento',
    descricao: 'A mensagem pede transferência, Pix ou pagamento. Confirme sempre por outro canal antes de pagar.',
    peso: 15,
    padroes: [
      /\bpix\b/, /\btransferencia\b/, /\bdeposit(o|a|ar)\b/, /\bpaga(r|mento) (a |da |uma )?taxa\b/,
      /\bboleto\b/, /\bchave (pix|aleatoria)\b/,
    ],
  },
  {
    id: 'pedido-dinheiro',
    titulo: 'Pedido de dinheiro emprestado',
    descricao: 'Pedidos de dinheiro "rápido" vindos de conhecidos podem ser de alguém se passando por eles.',
    peso: 25,
    padroes: [
      /\bme (empresta|emprestar|arruma|ajuda com)\b/, /\bpreciso de (um )?dinheiro\b/,
      /\bpode me (fazer|mandar) um pix\b/, /\bte devolvo (amanha|hoje|depois)\b/, /\bpagar uma conta\b/,
    ],
  },
  {
    id: 'numero-novo',
    titulo: 'Pessoa diz que trocou de número',
    descricao: 'O golpe do "troquei de número" usa a foto de um parente ou amigo para pedir dinheiro.',
    peso: 35,
    padroes: [
      /\btroquei de (numero|celular|chip)\b/, /\b(esse|este) (e|eh) (o )?meu (numero )?novo\b/,
      /\bmeu (numero|zap|whats) novo\b/, /\bsalva (esse|este|meu) (numero|contato)\b/,
      /\bcelular (quebrou|caiu|foi roubado)\b/, /\bperdi meu (celular|chip)\b/,
    ],
  },
  {
    id: 'codigo-verificacao',
    titulo: 'Pedido de código de verificação',
    descricao: 'Ninguém legítimo pede o código que chegou por SMS. Com ele, o golpista clona seu WhatsApp ou conta.',
    peso: 45,
    padroes: [
      /\bcodigo (de verificacao|de seguranca|de 6 digitos|que (te )?(chegou|enviamos|foi enviado))\b/,
      /\b(me )?(manda|envia|passa|informe?) o codigo\b/, /\bcodigo (por|via) sms\b/,
    ],
  },
  {
    id: 'dados-sensiveis',
    titulo: 'Pedido de dados pessoais ou senha',
    descricao: 'A mensagem pede CPF, senha ou dados do cartão. Empresas sérias não pedem isso por mensagem.',
    peso: 35,
    padroes: [
      /\bsenha\b/, /\bcvv\b/, /\bcodigo de seguranca do cartao\b/, /\bdados do (seu )?cartao\b/,
      /\b(informe|confirme|envie|digite|mande) (o |seu |sua )?(cpf|rg|data de nascimento|numero do cartao)\b/,
    ],
  },
  {
    id: 'premio',
    titulo: 'Promessa de prêmio ou dinheiro fácil',
    descricao: 'Prêmios inesperados, sorteios que você não participou e "dinheiro fácil" são iscas clássicas.',
    peso: 25,
    padroes: [
      /\bparabens\b.*\b(ganhou|sorteado|premiado|selecionado)\b/, /\bvoce (ganhou|foi sorteado|foi selecionado)\b/,
      /\bresgat(e|ar) (seu|o) (premio|brinde|bonus|saldo|valor)\b/, /\bpremio\b/, /\bbrinde gratis\b/,
      /\bvalores a receber\b/, /\bdinheiro esquecido\b/,
    ],
  },
  {
    id: 'emprego-falso',
    titulo: 'Oferta de trabalho fácil',
    descricao: 'Vagas que pagam para curtir vídeos ou "trabalhar de casa ganhando muito" geralmente terminam pedindo dinheiro.',
    peso: 45,
    padroes: [
      /\b(curtir|avaliar|assistir) (videos|produtos|posts)\b/, /\brenda extra\b/, /\btrabalh(e|ar) de casa\b/,
      /\bganhe (ate )?r\$ ?\d/, /\bsem experiencia\b.*\bganh/, /\btarefas? (simples|online)\b.*\b(r\$|ganh|pag)/,
    ],
  },
  {
    id: 'entrega-taxa',
    titulo: 'Encomenda retida ou taxa de entrega',
    descricao: 'Golpistas fingem ser os Correios ou transportadoras e cobram uma "taxa" para liberar um pacote.',
    peso: 30,
    padroes: [
      /\b(encomenda|pacote|objeto|pedido) (esta |foi )?(retid|tributad|parad|aguardando)/,
      /\btaxa (de entrega|alfandegaria|de importacao|de liberacao|de reenvio)\b/, /\bentrega (nao realizada|falhou)\b/,
    ],
  },
  {
    id: 'divida-multa',
    titulo: 'Cobrança de dívida, multa ou pendência',
    descricao: 'Ameaças de nome sujo, multa ou processo assustam para fazer você pagar sem conferir.',
    peso: 20,
    padroes: [
      /\b(nome|cpf) (sera |esta )?(negativad|sujo|irregular|pendente)/, /\bdivida (ativa|pendente|em aberto)\b/,
      /\bmulta (pendente|em aberto|vencida)\b/, /\bprocesso judicial\b/, /\bpendencia\b/, /\bacordo (com desconto|especial)\b/,
    ],
  },
  {
    id: 'investimento',
    titulo: 'Investimento com lucro garantido',
    descricao: 'Ninguém garante lucro alto e rápido. Promessas assim são pirâmides ou golpes de investimento.',
    peso: 45,
    padroes: [
      /\blucro garantido\b/, /\brendimento (garantido|diario)\b/, /\b(dobr|multiplic)(a|e|ar) (seu|o) dinheiro\b/,
      /\b\d{2,}% (ao dia|por dia|em \d+ dias)\b/, /\bcripto(moeda)?s?\b.*\b(garantid|lucro)/,
    ],
  },
  {
    id: 'instituicao',
    titulo: 'Se apresenta como banco, empresa ou governo',
    descricao: 'A mensagem usa o nome de uma instituição conhecida. Confirme sempre pelo app ou site oficial, nunca pelo link recebido.',
    peso: 10,
    padroes: [
      /\b(itau|bradesco|santander|caixa|banco do brasil|nubank|banco inter|picpay|mercado pago|mercado livre)\b/,
      /\b(correios|receita federal|gov\.?br|serasa|detran|inss|shopee|amazon|magalu|netflix)\b/,
      /\b(ifood|uber|claro|vivo|tim|sabesp|cemig|copel|cpfl|enel|americanas|casas bahia|kabum|shein|aliexpress)\b/,
    ],
  },
  {
    id: 'suporte-falso',
    titulo: 'Falso suporte técnico',
    descricao: 'Pedem para instalar programa de acesso remoto ou dizem que seu aparelho está com vírus. Com acesso remoto, o golpista controla seu celular ou computador.',
    peso: 40,
    padroes: [
      /\b(anydesk|teamviewer|rustdesk|acesso remoto)\b/,
      /\bseu (computador|celular|aparelho|dispositivo) (esta|foi) (infectado|hackeado|invadido|com virus)\b/,
      /\b(baix|instal)(e|ar) o (aplicativo|app|programa) (de|do) (suporte|seguranca|atendimento)\b/,
    ],
  },
  {
    id: 'comprovante-falso',
    titulo: 'Pagamento "a mais" ou comprovante estranho',
    descricao: 'Golpe do Pix agendado ou do "paguei a mais": mostram um comprovante que não foi pago de verdade e pedem para você devolver a diferença.',
    peso: 40,
    padroes: [
      /\bpix agendado\b/,
      /\b(paguei|transferi|mandei|depositei|fiz o pix) (a mais|errado|por engano|duas vezes)\b/,
      /\bdevolv(e|a|er|ido) (a diferenca|o valor|o excedente)\b/,
      /\bcomprovante\b.*\b(agendad|programad)/,
    ],
  },
  {
    id: 'emprestimo-falso',
    titulo: 'Empréstimo fácil com taxa antecipada',
    descricao: 'Empréstimo "aprovado" sem você pedir, ou que exige pagar uma taxa antes de liberar o dinheiro. Instituições sérias descontam taxas do próprio empréstimo.',
    peso: 40,
    padroes: [
      /\b(emprestimo|credito) (pre-?aprovado|aprovado|liberado)\b/,
      /\b(taxa|deposito|pagamento) (antecipad|de liberacao|para liberar|de abertura de credito)/,
      /\bsem consulta (ao |a )?(spc|serasa|score)\b/,
      /\bmargem consignavel\b/,
    ],
  },
  {
    id: 'leilao-falso',
    titulo: 'Leilão com preço bom demais',
    descricao: 'Sites e perfis de leilão falsos anunciam carros e motos muito abaixo do preço e pedem pagamento por Pix.',
    peso: 35,
    padroes: [/\bleil(ao|oes|oeiro)\b.*\b(veiculo|carro|moto|lance|arremat|lote)/, /\b(arremate|lance) (agora|ja)\b/],
  },
  {
    id: 'saudacao-generica',
    titulo: 'Saudação genérica',
    descricao: 'Empresas com quem você tem cadastro costumam chamar você pelo nome, não por "prezado cliente".',
    peso: 5,
    padroes: [/\b(prezado|caro|querido) (cliente|usuario|correntista|contribuinte)\b/],
  },
]

/** Combinações que, juntas, são fortíssimo indício de golpe. */
const COMBINACOES: { ids: string[]; bonus: number }[] = [
  { ids: ['numero-novo', 'pedido-dinheiro'], bonus: 25 },
  { ids: ['numero-novo', 'pedido-pix'], bonus: 20 },
  { ids: ['conta-bloqueada', 'link'], bonus: 15 },
  { ids: ['entrega-taxa', 'link'], bonus: 15 },
  { ids: ['premio', 'link'], bonus: 10 },
  { ids: ['divida-multa', 'pedido-pix'], bonus: 15 },
  { ids: ['instituicao', 'url-imitacao-marca'], bonus: 15 },
  { ids: ['tel-estrangeiro', 'emprego-falso'], bonus: 20 },
  { ids: ['tel-estrangeiro', 'investimento'], bonus: 20 },
  { ids: ['emprestimo-falso', 'pedido-pix'], bonus: 15 },
  { ids: ['suporte-falso', 'instituicao'], bonus: 10 },
]

const RECOMENDACOES: Record<string, string> = {
  'numero-novo': 'Ligue para o número antigo da pessoa (ou faça uma chamada de vídeo) antes de qualquer coisa.',
  'pedido-dinheiro': 'Não faça Pix para quem pede dinheiro por mensagem sem confirmar por ligação ou pessoalmente.',
  'pedido-pix': 'Antes de pagar, confira o nome do recebedor no app do banco — se for diferente do esperado, pare.',
  'codigo-verificacao': 'Nunca compartilhe códigos recebidos por SMS. Ative a verificação em duas etapas no WhatsApp.',
  'dados-sensiveis': 'Não informe senha, CPF ou dados do cartão. Seu banco nunca pede isso por mensagem.',
  'conta-bloqueada': 'Abra o aplicativo oficial do banco ou empresa digitando o endereço você mesmo — não use o link.',
  'entrega-taxa': 'Consulte o rastreio no site oficial dos Correios (correios.com.br) ou da loja onde comprou.',
  premio: 'Desconfie de prêmios que você não pediu. Não pague "taxa" para receber prêmio.',
  'emprego-falso': 'Empregos reais não cobram para você começar a trabalhar.',
  'divida-multa': 'Consulte pendências apenas pelos canais oficiais (gov.br, Serasa, site do órgão).',
  investimento: 'Verifique se a empresa é autorizada na CVM (gov.br/cvm) antes de investir.',
  'url-imitacao-marca': 'Não abra o link: ele imita o site de uma empresa conhecida.',
  'url-encurtador': 'Links encurtados escondem o destino — evite clicar se não souber quem enviou.',
  'suporte-falso': 'Nunca instale programas de acesso remoto a pedido de quem entrou em contato com você.',
  'comprovante-falso': 'Confira no extrato do seu banco se o dinheiro realmente entrou antes de devolver qualquer valor.',
  'emprestimo-falso': 'Não pague taxa para liberar empréstimo. Contrate só pelo app ou agência do seu banco.',
  'leilao-falso': 'Confira se o leiloeiro está registrado na Junta Comercial do estado antes de dar qualquer lance.',
  'tel-estrangeiro': 'Desconfie de ofertas de emprego ou investimento vindas de números de outros países.',
  'pix-recebedor-divergente': 'Não pague: o Pix vai para outra pessoa, não para a empresa citada na mensagem.',
  'pix-adulterado': 'Não use este código Pix: ele foi alterado. Peça um novo código pelo app oficial da empresa.',
  'boleto-invalido': 'Não pague este boleto. Emita a segunda via direto no site ou app oficial da empresa.',
}

const RECOMENDACOES_PADRAO = {
  risco: [
    'Não clique em links nem baixe arquivos dessa mensagem.',
    'Em caso de dúvida, procure a empresa ou pessoa por um canal oficial que você mesmo encontrou.',
    'Se já passou dados ou fez pagamento, avise seu banco imediatamente e registre um boletim de ocorrência.',
  ],
  seguro: [
    'Não encontramos sinais fortes de golpe, mas continue atento a pedidos de dinheiro, senhas ou códigos.',
    'Na dúvida, confirme com a pessoa ou empresa por outro canal.',
  ],
}

export function nivelPorPontuacao(pontuacao: number): RiskLevel {
  if (pontuacao >= 70) return 'critico'
  if (pontuacao >= 45) return 'alto'
  if (pontuacao >= 20) return 'medio'
  return 'baixo'
}

const RESUMOS: Record<RiskLevel, string> = {
  critico: 'Esta mensagem tem várias características de golpe. Não responda, não clique e não pague nada.',
  alto: 'Há sinais fortes de golpe. Trate com muita desconfiança e confirme por um canal oficial.',
  medio: 'Encontramos alguns sinais suspeitos. Tenha cautela antes de agir.',
  baixo: 'Não encontramos sinais claros de golpe, mas fique atento.',
}

function montarResultado(sinais: Signal[], tipoEntrada: InputType): AnalysisResult {
  const ids = new Set(sinais.map((s) => s.id))
  if (sinais.some((s) => s.id.startsWith('url-'))) ids.add('link')

  let pontuacao = sinais.reduce((acc, s) => acc + s.peso, 0)
  for (const c of COMBINACOES) {
    if (c.ids.every((id) => ids.has(id))) pontuacao += c.bonus
  }
  pontuacao = Math.min(100, pontuacao)

  const nivel = nivelPorPontuacao(pontuacao)
  const especificas = [...ids].map((id) => RECOMENDACOES[id]).filter(Boolean)
  const recomendacoes =
    nivel === 'baixo'
      ? RECOMENDACOES_PADRAO.seguro
      : [...new Set([...especificas, ...RECOMENDACOES_PADRAO.risco])].slice(0, 5)

  return {
    nivel,
    pontuacao,
    resumo: RESUMOS[nivel],
    sinais: [...sinais].sort((a, b) => b.peso - a.peso),
    recomendacoes,
    origem: 'regras',
    tipoEntrada,
  }
}

/** Analisa uma mensagem de texto (e os links dentro dela) apenas com regras locais. */
export function analisarTexto(texto: string): AnalysisResult {
  const norm = normalizar(texto)
  const sinais: Signal[] = []

  for (const r of REGRAS) {
    if (r.padroes.some((p) => p.test(norm))) {
      sinais.push({ id: r.id, titulo: r.titulo, descricao: r.descricao, peso: r.peso })
    }
  }

  sinais.push(...sinaisDosAchados(texto, extrairAchados(texto)))

  const vistos = new Set<string>()
  for (const url of extrairUrls(texto)) {
    for (const s of analisarUrl(url)) {
      if (vistos.has(s.id)) continue
      vistos.add(s.id)
      sinais.push(s)
    }
  }

  return montarResultado(sinais, 'texto')
}

/** Analisa um link isolado apenas com regras locais. */
export function analisarLink(link: string): AnalysisResult {
  if (!parseUrl(link)) {
    throw new Error('Link inválido. Cole um endereço como "site.com.br" ou "https://site.com.br".')
  }
  return montarResultado(analisarUrl(link), 'link')
}
