export interface Exemplo {
  rotulo: string
  valor: string
}

export const EXEMPLOS_TEXTO: Exemplo[] = [
  {
    rotulo: 'Falso parente',
    valor:
      'Oi mãe, tudo bem? Troquei de número, salva esse aqui. Tô precisando de um favor urgente, preciso pagar uma conta ainda hoje e meu app do banco tá travado. Consegue me fazer um pix de R$ 1.850? Te devolvo amanhã cedo',
  },
  {
    rotulo: 'Falso banco',
    valor:
      'BRADESCO INFORMA: Identificamos uma compra suspeita de R$ 2.399,90 no seu cartão. Caso não reconheça, regularize imediatamente para evitar o bloqueio da sua conta: https://bradesco.seguranca-cliente.online/atendimento',
  },
  {
    rotulo: 'Taxa dos Correios',
    valor:
      'CORREIOS: Sua encomenda BR2938475BR está retida aguardando pagamento da taxa alfandegária de R$ 9,87. Pague até hoje para evitar a devolução: bit.ly/correios-taxa-br',
  },
  {
    rotulo: 'Código do WhatsApp',
    valor:
      'Oi! Aqui é da organização do sorteio do grupo da escola. Te mandei um código de 6 dígitos por SMS pra confirmar sua participação, pode me passar o código que chegou aí?',
  },
  {
    rotulo: 'Emprego fácil',
    valor:
      'Olá! Vi seu perfil e temos uma vaga home office: ganhe R$ 250 por dia só para curtir vídeos no YouTube. Sem experiência, pagamento na hora via pix. Responda SIM para começar!',
  },
  {
    rotulo: 'Pix copia e cola',
    valor:
      'NUBANK: Sua fatura de R$ 487,30 está em atraso. Para evitar juros e o bloqueio do cartão, pague ainda hoje com o Pix copia e cola abaixo:\n00020126530014br.gov.bcb.pix0131pagamentos.fatura2026@gmail.com5204000053039865406487.305802BR5915MARCOS P SANTOS6006CUIABA62070503***6304024F',
  },
  {
    rotulo: 'Boleto adulterado',
    valor:
      'Prezado cliente, segue a segunda via atualizada do seu boleto da Claro. Evite o corte da linha pagando até 04/12:\n23793.38193 00000.091231 45670.001507 1 16500000814990',
  },
  {
    rotulo: 'Número de fora',
    valor:
      'Olá! Somos uma agência de marketing e estamos contratando para trabalho de casa: ganhe de R$ 200 a R$ 800 por dia avaliando produtos. Fale com a recrutadora Ana pelo WhatsApp +62 812-3456-7890',
  },
  {
    rotulo: 'Mensagem normal',
    valor:
      'Oi, tudo bem? A reunião do trabalho de faculdade ficou para quinta às 19h na biblioteca. Leva o notebook que a gente termina os slides lá.',
  },
]

export const EXEMPLOS_LINK: Exemplo[] = [
  { rotulo: 'Imita banco', valor: 'http://itau-desbloqueio.xyz/login' },
  { rotulo: 'Letra trocada', valor: 'https://nubamk.com.br/atualizar-cadastro' },
  // O "і" abaixo é a letra cirílica U+0456 — visualmente idêntica ao "i" comum.
  { rotulo: 'Letra estrangeira', valor: 'https://www.іtau.com.br/login' },
  { rotulo: 'Truque do @', valor: 'https://www.gov.br@valores-receber.top/consulta' },
  { rotulo: 'Encurtado', valor: 'https://bit.ly/3xPremio' },
  // Endereço de teste oficial do Google: sempre consta como phishing na lista do Safe Browsing.
  { rotulo: 'Denunciado ao Google', valor: 'https://testsafebrowsing.appspot.com/s/phishing.html' },
  { rotulo: 'Site oficial', valor: 'https://www.correios.com.br' },
]
