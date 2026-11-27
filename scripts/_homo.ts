import { analisarLink, analisarTexto } from '../src/engine/rules'
import { extrairUrls } from '../src/engine/normalize'
const links = ['https://www.іtau.com.br', 'https://рicpay.com/login', 'https://www.pаypal.com', 'https://xn--tau-0nd.com.br']
for (const l of links) { const r = analisarLink(l); console.log(JSON.stringify(l), new URL(l).hostname, '=>', r.nivel, r.pontuacao, r.sinais.map(s => s.id).join(',')) }
const t = 'Acesse іtau.com.br/seguro para atualizar'
console.log('extraido do texto:', extrairUrls(t), analisarTexto(t).nivel)
