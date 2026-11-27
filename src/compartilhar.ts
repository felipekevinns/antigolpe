import type { ItemHistorico } from './historico'

const TITULOS = { critico: 'GOLPE QUASE CERTO', alto: 'MUITO SUSPEITO', medio: 'SUSPEITO', baixo: 'Sem sinais de golpe' }

/** Compartilha o resultado (WhatsApp etc. no celular) ou copia, no computador. */
export async function compartilhar(item: ItemHistorico, avisar: (m: string) => void) {
  const r = item.resultado
  const texto = [
    `AntiGolpe — ${TITULOS[r.nivel]} (${r.pontuacao}/100)`,
    r.tipoGolpe ? `Tipo: ${r.tipoGolpe}` : '',
    r.resumo,
    r.sinais.length ? 'Sinais: ' + r.sinais.map((s) => s.titulo).join('; ') : '',
    `Verifique suas mensagens em ${location.origin}`,
  ]
    .filter(Boolean)
    .join('\n')
  try {
    if (navigator.share) await navigator.share({ title: 'AntiGolpe', text: texto })
    else {
      await navigator.clipboard.writeText(texto)
      avisar('Resultado copiado — cole no WhatsApp')
    }
  } catch {
    /* usuário cancelou o compartilhamento */
  }
}
