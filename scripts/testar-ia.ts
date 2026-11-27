// Teste manual contra a IA real: npx tsx scripts/testar-ia.ts
// Usa a cota gratuita — rode só quando quiser conferir se a IA está respondendo.
import { analisarComIA, MODELOS } from '../src/ai/gemini'

const exemplos = [
  'Oi mãe, troquei de número, salva esse. Preciso de um pix de 800 reais pra pagar um boleto hoje, te devolvo amanhã',
  'Bom dia! A reunião de amanhã foi remarcada para as 15h.',
]

console.log('Modelos:', MODELOS.join(', '))
for (const texto of exemplos) {
  const inicio = Date.now()
  try {
    const r = await analisarComIA({ tipo: 'texto', texto })
    console.log(`\n[${r.nivel.toUpperCase()} ${r.pontuacao}] ${(Date.now() - inicio) / 1000}s — ${r.tipoGolpe ?? '-'}`)
    console.log(r.resumo)
    r.sinais.forEach((s) => console.log(' •', s.titulo))
  } catch (e) {
    console.error('\nFALHOU:', e)
    process.exitCode = 1
  }
}
