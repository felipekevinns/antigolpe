import { describe, expect, it } from 'vitest'
import { extrairAchados, sinaisDosAchados } from './achados'
import { lerBoleto, modulo10, modulo11Arrecadacao, modulo11Bancario } from './boleto'
import { cpfValido, crc16, encontrarPix, lerPix, tipoDaChave } from './pix'
import { analisarLink, analisarTexto } from './rules'
import { telefonesEstrangeiros } from './telefone'

// ---------- Ajudantes para montar códigos válidos nos testes ----------
const campo = (id: string, valor: string) => id + String(valor.length).padStart(2, '0') + valor

function montarPix(o: { chave: string; nome: string; cidade: string; valor?: string }): string {
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', o.chave)
  const corpo =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    (o.valor ? campo('54', o.valor) : '') +
    campo('58', 'BR') +
    campo('59', o.nome) +
    campo('60', o.cidade) +
    campo('62', campo('05', '***')) +
    '6304'
  return corpo + crc16(corpo)
}

/** Monta uma linha digitável bancária válida a partir de banco, fator, valor e campo livre. */
function montarBoleto(banco: string, fator: string, valorCentavos: string, campoLivre: string): string {
  const semDv = banco + '9' + fator + valorCentavos + campoLivre
  const dvGeral = modulo11Bancario(semDv)
  const c1 = banco + '9' + campoLivre.slice(0, 5)
  const c2 = campoLivre.slice(5, 15)
  const c3 = campoLivre.slice(15, 25)
  return c1 + modulo10(c1) + c2 + modulo10(c2) + c3 + modulo10(c3) + dvGeral + fator + valorCentavos
}

// ---------- Pix ----------
describe('Pix copia e cola', () => {
  // Exemplo oficial do Manual de Padrões para Iniciação do Pix (Banco Central).
  const EXEMPLO_BCB =
    '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D'

  it('confere o CRC do exemplo oficial do Banco Central', () => {
    expect(crc16(EXEMPLO_BCB.slice(0, -4))).toBe('1D3D')
  })

  it('lê recebedor, cidade, chave e tipo da chave', () => {
    expect(lerPix(EXEMPLO_BCB)).toMatchObject({
      valido: true,
      recebedor: 'Fulano de Tal',
      cidade: 'BRASILIA',
      chave: '123e4567-e12b-12d1-a456-426655440000',
      tipoChave: 'aleatoria',
      dinamico: false,
    })
  })

  it('lê o valor quando informado', () => {
    const codigo = montarPix({ chave: 'golpista@email.com', nome: 'JOSE DA SILVA', cidade: 'SAO PAULO', valor: '1850.00' })
    expect(lerPix(codigo)).toMatchObject({ valido: true, valor: 1850, tipoChave: 'email', recebedor: 'JOSE DA SILVA' })
  })

  it('detecta código alterado (CRC não confere)', () => {
    const adulterado = EXEMPLO_BCB.replace('Fulano de Tal', 'Fulano de Tav')
    expect(lerPix(adulterado)?.valido).toBe(false)
  })

  it('encontra o código no meio de uma mensagem', () => {
    const msg = `Olá! Segue o Pix para regularizar:\n${EXEMPLO_BCB}\nObrigado.`
    expect(encontrarPix(msg)).toHaveLength(1)
  })

  it('identifica tipos de chave', () => {
    expect(tipoDaChave('+5511987654321')).toBe('telefone')
    expect(tipoDaChave('52998224725')).toBe('cpf')
    expect(tipoDaChave('12345678000199')).toBe('cnpj')
    expect(cpfValido('529.982.247-25')).toBe(true)
    expect(cpfValido('111.111.111-11')).toBe(false)
  })

  it('Pix para pessoa diferente da empresa citada é sinal forte', () => {
    const codigo = montarPix({ chave: 'x@y.com', nome: 'JOSE DA SILVA', cidade: 'SAO PAULO', valor: '89.90' })
    const texto = `Itaú: regularize sua fatura com o Pix copia e cola:\n${codigo}`
    const sinais = sinaisDosAchados(texto, extrairAchados(texto))
    const s = sinais.find((x) => x.id === 'pix-recebedor-divergente')
    expect(s?.descricao).toContain('JOSE DA SILVA')
    expect(s?.descricao).toContain('Itaú')
    expect(['alto', 'critico']).toContain(analisarTexto(texto).nivel)
  })

  it('Pix cujo recebedor é a própria empresa citada não gera alerta de divergência', () => {
    const codigo = montarPix({ chave: '60701190000104', nome: 'ITAU UNIBANCO SA', cidade: 'SAO PAULO' })
    const texto = `Itaú: pague com o Pix ${codigo}`
    const ids = sinaisDosAchados(texto, extrairAchados(texto)).map((s) => s.id)
    expect(ids).not.toContain('pix-recebedor-divergente')
  })
})

// ---------- Boleto ----------
describe('Boleto', () => {
  const linha = montarBoleto('341', '1645', '0000018990', '1790010104351004791020150')

  it('linha bancária válida: banco, valor e vencimento', () => {
    const b = lerBoleto(linha)
    expect(b).toMatchObject({ tipo: 'bancario', valido: true, banco: { codigo: '341', nome: 'Itaú' }, valor: 189.9 })
    // Fator 1645 no ciclo novo (1000 = 22/02/2025) → 645 dias depois.
    expect(b?.vencimento).toBe('2026-11-29')
  })

  it('aceita a linha com pontos e espaços, como aparece no boleto', () => {
    const formatada = `${linha.slice(0, 5)}.${linha.slice(5, 10)} ${linha.slice(10, 15)}.${linha.slice(15, 21)} ${linha.slice(21, 26)}.${linha.slice(26, 32)} ${linha[32]} ${linha.slice(33)}`
    expect(lerBoleto(formatada)?.valido).toBe(true)
  })

  it('detecta linha adulterada (um dígito trocado)', () => {
    const errada = linha.slice(0, 40) + ((Number(linha[40]) + 1) % 10) + linha.slice(41)
    expect(lerBoleto(errada)?.valido).toBe(false)
  })

  it('conta de consumo (arrecadação) válida e inválida', () => {
    const blocos = ['83600000001', '59980001009', '01234567890', '12345678901']
    const linhaConta = blocos.map((b) => b + modulo10(b)).join('')
    const b = lerBoleto(linhaConta)
    expect(b).toMatchObject({ tipo: 'arrecadacao', valido: true, segmento: 'Energia elétrica e gás' })
    expect(b?.valor).toBeCloseTo(159.98, 2)
    expect(lerBoleto(linhaConta.slice(0, -1) + ((Number(linhaConta.at(-1)) + 1) % 10))?.valido).toBe(false)
    expect(modulo11Arrecadacao('01230067896')).toBeGreaterThanOrEqual(0)
  })

  it('boleto inválido em mensagem gera alerta', () => {
    const errada = linha.slice(0, 40) + ((Number(linha[40]) + 1) % 10) + linha.slice(41)
    const r = analisarTexto(`Segue o boleto atualizado da sua fatura: ${errada}`)
    expect(r.sinais.map((s) => s.id)).toContain('boleto-invalido')
    expect(['alto', 'critico']).toContain(r.nivel)
  })
})

// ---------- Telefones ----------
describe('Telefones estrangeiros', () => {
  it('identifica o país pelo código', () => {
    expect(telefonesEstrangeiros('Fale com a recrutadora: +62 812-3456-7890')).toEqual([
      { numero: '+62 812-3456-7890', ddi: '62', pais: 'Indonésia' },
    ])
    expect(telefonesEstrangeiros('Chama no +234 803 123 4567')[0].pais).toBe('Nigéria')
  })

  it('ignora números do Brasil', () => {
    expect(telefonesEstrangeiros('Meu número é +55 11 98765-4321')).toEqual([])
  })

  it('emprego falso + número estrangeiro é crítico', () => {
    const r = analisarTexto('Vaga home office! Ganhe R$ 300 por dia curtindo vídeos. Chame a recrutadora no WhatsApp +62 812 3456 7890')
    expect(r.sinais.map((s) => s.id)).toContain('tel-estrangeiro')
    expect(r.nivel).toBe('critico')
  })
})

// ---------- Regras novas de texto ----------
describe('Novos golpes de texto', () => {
  it.each([
    ['suporte-falso', 'Aqui é do suporte técnico do seu banco. Seu celular está infectado, instale o AnyDesk para resolvermos.'],
    ['comprovante-falso', 'Oi, fiz o pix a mais por engano, olha o comprovante. Pode devolver a diferença de R$ 300?'],
    ['emprestimo-falso', 'Seu empréstimo pré-aprovado de R$ 15.000 está liberado! Sem consulta ao SPC. Pague a taxa de liberação via Pix.'],
    ['leilao-falso', 'Leilão de veículos apreendidos: Corolla 2022 com lance inicial de R$ 18.000. Arremate agora!'],
  ])('detecta %s', (id, texto) => {
    const r = analisarTexto(texto)
    expect(r.sinais.map((s) => s.id)).toContain(id)
    expect(r.nivel).not.toBe('baixo')
  })

  it('não acusa mensagem comum que cita "ao vivo"', () => {
    expect(analisarTexto('O jogo vai passar ao vivo hoje às 21h, vem assistir aqui em casa').nivel).toBe('baixo')
  })
})

describe('Novas marcas nos links', () => {
  it.each(['http://vivo-fatura.xyz/pagar', 'https://ifood-premio.top', 'https://claro.segunda-via.online', 'http://uber-reembolso.click'])(
    '%s imita marca',
    (link) => {
      expect(analisarLink(link).sinais.map((s) => s.id)).toContain('url-imitacao-marca')
    },
  )

  it.each(['https://www.vivo.com.br', 'https://www.ifood.com.br', 'https://aovivo.com.br', 'https://otimo.com.br'])('%s não é acusado de imitar marca', (link) => {
    expect(analisarLink(link).sinais.map((s) => s.id)).not.toContain('url-imitacao-marca')
  })
})
