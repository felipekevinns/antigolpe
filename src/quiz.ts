export interface Pergunta {
  canal: 'WhatsApp' | 'SMS' | 'E-mail' | 'Instagram'
  remetente: string
  mensagem: string
  golpe: boolean
  /** Explicação curta mostrada depois da resposta. */
  explicacao: string
  /** O que entrega (ou o que mostra que é legítimo). */
  pistas: string[]
}

export const PERGUNTAS: Pergunta[] = [
  {
    canal: 'WhatsApp',
    remetente: '+55 11 9 4821-0937',
    mensagem: 'Oi pai, tô com número novo, o outro deu problema. Salva esse. Consegue me ajudar com um pix de 1.200? Te explico depois, é urgente',
    golpe: true,
    explicacao: 'Golpe do falso parente: número desconhecido, desculpa de "número novo" e pedido de dinheiro com urgência.',
    pistas: ['Número que você não conhece', '"Número novo" + pedido de Pix', 'Pressa e "te explico depois"'],
  },
  {
    canal: 'SMS',
    remetente: '29292',
    mensagem: 'Itau: Compra aprovada de R$ 34,90 em PADARIA BOM DIA, cartao final 4412. Nao reconhece? Ligue para o numero no verso do seu cartao.',
    golpe: false,
    explicacao: 'Aviso legítimo de compra: não tem link, não pede dados e manda você ligar para o número impresso no seu próprio cartão.',
    pistas: ['Sem link', 'Não pede senha nem código', 'Orienta usar o número do verso do cartão'],
  },
  {
    canal: 'SMS',
    remetente: '+55 21 9 7765-1203',
    mensagem: 'CORREIOS: Seu objeto esta retido por falta de pagamento da taxa de R$ 12,40. Regularize em ate 24h: correios-entrega.online/rastreio',
    golpe: true,
    explicacao: 'Os Correios não cobram taxa por SMS com link. O site termina em ".online", não em "correios.com.br".',
    pistas: ['Link fora do site oficial', 'Taxa pequena e prazo curto', 'Enviado de um celular comum'],
  },
  {
    canal: 'SMS',
    remetente: 'gov.br',
    mensagem: 'gov.br: 482913 e o seu codigo de verificacao. Nao compartilhe este codigo com ninguem.',
    golpe: false,
    explicacao: 'É um código que VOCÊ pediu ao entrar no gov.br. A mensagem em si é legítima — o golpe seria alguém pedir para você repassar esse código.',
    pistas: ['Você mesmo solicitou', 'Avisa para não compartilhar', 'Sem link'],
  },
  {
    canal: 'WhatsApp',
    remetente: 'Suporte WhatsApp',
    mensagem: 'Olá! Detectamos uma tentativa de acesso na sua conta. Para confirmar que é você, envie o código de 6 dígitos que acabamos de mandar por SMS.',
    golpe: true,
    explicacao: 'Clonagem de WhatsApp. O WhatsApp nunca pede o código por mensagem: quem tem o código instala sua conta em outro celular.',
    pistas: ['Pede o código recebido por SMS', 'Finge ser o suporte', 'Cria susto com "tentativa de acesso"'],
  },
  {
    canal: 'Instagram',
    remetente: '@outlet.iphone.oficial_br',
    mensagem: 'Queima de estoque! iPhone 15 Pro lacrado por R$ 1.499 só hoje! Pagamento somente via Pix, envio imediato. Últimas 3 unidades!',
    golpe: true,
    explicacao: 'Loja falsa: preço muito abaixo do mercado, só aceita Pix (sem como contestar) e pressão de "últimas unidades".',
    pistas: ['Preço bom demais', 'Só Pix', 'Urgência de "só hoje"'],
  },
  {
    canal: 'WhatsApp',
    remetente: 'Carla (vizinha)',
    mensagem: 'Oi! O síndico avisou que amanhã cortam a água das 9h às 13h pra manutenção da caixa. Já enche uns baldes.',
    golpe: false,
    explicacao: 'Mensagem comum de um contato conhecido: não pede dinheiro, dados nem cliques.',
    pistas: ['Contato conhecido', 'Nenhum pedido', 'Sem link'],
  },
  {
    canal: 'WhatsApp',
    remetente: '+62 812-5531-0042',
    mensagem: 'Olá! Sou Mariana, recrutadora da agência DigitalStar. Pagamos R$ 50 por cada vídeo que você curtir no YouTube, até R$ 600 por dia. Posso te explicar?',
    golpe: true,
    explicacao: 'Golpe da tarefa: pagam pouco no início para ganhar confiança e depois pedem "investimento" para liberar ganhos maiores. O número é da Indonésia (+62).',
    pistas: ['Número de outro país', 'Dinheiro fácil por curtir vídeos', 'Contato que você não pediu'],
  },
  {
    canal: 'E-mail',
    remetente: 'Netflix <no-reply@netflix-pagamentos.com>',
    mensagem: 'Não foi possível processar seu último pagamento. Sua conta será suspensa em 48 horas. Atualize seus dados de cartão: netflix-pagamentos.com/conta',
    golpe: true,
    explicacao: 'O domínio "netflix-pagamentos.com" não é da Netflix (o oficial é netflix.com). Ameaça de suspensão para fazer você digitar o cartão.',
    pistas: ['Remetente com domínio falso', 'Ameaça de suspensão', 'Pede dados do cartão'],
  },
  {
    canal: 'WhatsApp',
    remetente: 'Comprador OLX',
    mensagem: 'Oi! Fiz o pix da bicicleta mas sem querer mandei R$ 800 em vez de R$ 600, olha o comprovante. Pode me devolver os 200 de diferença?',
    golpe: true,
    explicacao: 'Golpe do "paguei a mais": o comprovante é falso ou de um Pix agendado que será cancelado. Confira o extrato antes de devolver qualquer valor.',
    pistas: ['Pede para devolver diferença', 'Mostra comprovante em vez de você conferir o extrato', 'Pressão para agir rápido'],
  },
]

export function mensagemFinal(acertos: number, total: number): { titulo: string; texto: string } {
  const p = acertos / total
  if (p === 1) return { titulo: 'Gabaritou!', texto: 'Você reconhece golpes como um especialista. Compartilhe o quiz com quem você quer proteger.' }
  if (p >= 0.8) return { titulo: 'Muito bem!', texto: 'Você está atento. Revise as que errou: golpistas exploram justamente esses detalhes.' }
  if (p >= 0.5) return { titulo: 'Quase lá', texto: 'Alguns golpes passaram. Confira as dicas e, na dúvida, examine a mensagem no AntiGolpe.' }
  return { titulo: 'Cuidado redobrado', texto: 'Golpes bem feitos enganam qualquer um. Leia as dicas e use o AntiGolpe antes de clicar ou pagar.' }
}
