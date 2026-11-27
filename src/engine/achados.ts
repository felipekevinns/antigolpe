/**
 * "Achados": fatos verificáveis extraídos da mensagem — códigos Pix, boletos e
 * telefones estrangeiros. Diferente das regras de texto (que avaliam o tom),
 * aqui a conferência é matemática e vale com ou sem IA.
 */
import { encontrarBoletos, type BoletoInfo } from './boleto'
import { normalizar } from './normalize'
import { encontrarPix, type PixInfo } from './pix'
import { telefonesEstrangeiros, type TelefoneEstrangeiro } from './telefone'
import type { Signal } from './types'

export interface Achados {
  pix: PixInfo[]
  boletos: BoletoInfo[]
  telefones: TelefoneEstrangeiro[]
}

/** Empresas citadas com frequência em golpes, para comparar com o recebedor do Pix. */
const EMPRESAS: { chave: string; nome: string; padrao: RegExp }[] = [
  { chave: 'itau', nome: 'Itaú', padrao: /\bitau\b/ },
  { chave: 'bradesco', nome: 'Bradesco', padrao: /\bbradesco\b/ },
  { chave: 'santander', nome: 'Santander', padrao: /\bsantander\b/ },
  { chave: 'caixa', nome: 'Caixa', padrao: /\bcaixa (economica|federal)\b|\bcaixa tem\b/ },
  { chave: 'bancodobrasil', nome: 'Banco do Brasil', padrao: /\bbanco do brasil\b/ },
  { chave: 'nubank', nome: 'Nubank', padrao: /\bnubank\b/ },
  { chave: 'picpay', nome: 'PicPay', padrao: /\bpicpay\b/ },
  { chave: 'mercadopago', nome: 'Mercado Pago', padrao: /\bmercado pago\b/ },
  { chave: 'mercadolivre', nome: 'Mercado Livre', padrao: /\bmercado livre\b/ },
  { chave: 'correios', nome: 'Correios', padrao: /\bcorreios\b/ },
  { chave: 'shopee', nome: 'Shopee', padrao: /\bshopee\b/ },
  { chave: 'amazon', nome: 'Amazon', padrao: /\bamazon\b/ },
  { chave: 'magalu', nome: 'Magalu', padrao: /\bmagalu\b|\bmagazine luiza\b/ },
  { chave: 'netflix', nome: 'Netflix', padrao: /\bnetflix\b/ },
  { chave: 'ifood', nome: 'iFood', padrao: /\bifood\b/ },
  { chave: 'serasa', nome: 'Serasa', padrao: /\bserasa\b/ },
  { chave: 'detran', nome: 'Detran', padrao: /\bdetran\b/ },
  { chave: 'receita', nome: 'Receita Federal', padrao: /\breceita federal\b/ },
]

export function empresasCitadas(texto: string): { chave: string; nome: string }[] {
  const norm = normalizar(texto)
  return EMPRESAS.filter((e) => e.padrao.test(norm))
}

export function extrairAchados(texto: string): Achados {
  return {
    pix: encontrarPix(texto),
    boletos: encontrarBoletos(texto),
    telefones: telefonesEstrangeiros(texto),
  }
}

export function temAchados(a: Achados): boolean {
  return a.pix.length + a.boletos.length + a.telefones.length > 0
}

const real = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function sinaisDosAchados(texto: string, a: Achados): Signal[] {
  const sinais: Signal[] = []
  const citadas = empresasCitadas(texto)

  for (const pix of a.pix) {
    if (!pix.valido) {
      sinais.push({
        id: 'pix-adulterado',
        titulo: 'Código Pix alterado',
        descricao: 'A "assinatura" no fim do código Pix não confere: ele foi modificado depois de gerado ou está incompleto.',
        peso: 50,
      })
    }
    const recebedor = pix.recebedor ? normalizar(pix.recebedor).replace(/\s+/g, '') : ''
    const divergente = recebedor && citadas.length > 0 && !citadas.some((e) => recebedor.includes(e.chave))
    if (divergente) {
      sinais.push({
        id: 'pix-recebedor-divergente',
        titulo: 'O Pix não vai para a empresa citada',
        descricao: `A mensagem fala em ${citadas.map((e) => e.nome).join(' e ')}, mas o código Pix manda o dinheiro para "${pix.recebedor}"${pix.cidade ? ` (${pix.cidade})` : ''}.`,
        peso: 50,
      })
    } else if (pix.tipoChave === 'cpf' && citadas.length > 0) {
      sinais.push({
        id: 'pix-pessoa-fisica',
        titulo: 'Pix para pessoa física',
        descricao: 'A chave do Pix é um CPF: o dinheiro vai para uma pessoa, não para a empresa citada.',
        peso: 30,
      })
    }
  }

  for (const b of a.boletos) {
    if (!b.valido) {
      sinais.push({
        id: 'boleto-invalido',
        titulo: 'Boleto com números que não conferem',
        descricao: 'Os dígitos de verificação da linha do boleto não batem. Boletos adulterados por golpistas costumam ter esse defeito (ou ele foi digitado errado).',
        peso: 55,
      })
    } else if (b.valor && b.banco && citadas.length > 0) {
      sinais.push({
        id: 'boleto-conferir',
        titulo: `Boleto de ${real(b.valor)} emitido pelo ${b.banco.nome}`,
        descricao: 'Os números do boleto são válidos, mas isso não garante que ele seja da empresa citada. Confira o nome do beneficiário no app do banco antes de pagar.',
        peso: 5,
      })
    }
  }

  const paises = [...new Set(a.telefones.map((t) => `+${t.ddi} (${t.pais})`))]
  if (paises.length) {
    sinais.push({
      id: 'tel-estrangeiro',
      titulo: 'Número de outro país',
      descricao: `A mensagem cita número${paises.length > 1 ? 's' : ''} de fora do Brasil: ${paises.join(', ')}. Golpes de emprego e investimento pelo WhatsApp costumam vir de números estrangeiros.`,
      peso: 25,
    })
  }

  return sinais
}
