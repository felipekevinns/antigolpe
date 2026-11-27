/**
 * Google Safe Browsing — a mesma lista de sites perigosos usada pelo Chrome.
 * Gratuito para uso não comercial. A chave é pública por natureza (vai no site),
 * mas fica restrita ao domínio do AntiGolpe e só a esta API no Google Cloud.
 */
import type { Signal } from './engine/types'
import { parseUrl } from './engine/url'

export const CHAVE_SAFE_BROWSING = 'AIzaSyDnjo2tEugFOd2NDish_L4MuLEs_gvX2T8'

export type TipoAmeaca = 'SOCIAL_ENGINEERING' | 'MALWARE' | 'UNWANTED_SOFTWARE' | 'POTENTIALLY_HARMFUL_APPLICATION'

export interface Ameaca {
  url: string
  tipo: TipoAmeaca
}

export type ResultadoLista = { estado: 'encontrado'; ameacas: Ameaca[] } | { estado: 'limpo' } | { estado: 'indisponivel' }

const DESCRICAO: Record<TipoAmeaca, string> = {
  SOCIAL_ENGINEERING: 'site de phishing (página falsa para roubar dados)',
  MALWARE: 'site que tenta instalar vírus',
  UNWANTED_SOFTWARE: 'site que distribui programas indesejados',
  POTENTIALLY_HARMFUL_APPLICATION: 'site com aplicativos perigosos',
}

/** Endereços de teste oficiais do Google: sempre aparecem como perigosos. */
export const URL_TESTE_PHISHING = 'https://testsafebrowsing.appspot.com/s/phishing.html'

function variantes(urls: string[]): string[] {
  const lista = new Set<string>()
  for (const u of urls) {
    const url = parseUrl(u)
    if (!url) continue
    lista.add(url.href)
    // Consulta também a outra variante de protocolo (http/https).
    const outro = new URL(url.href)
    outro.protocol = url.protocol === 'https:' ? 'http:' : 'https:'
    lista.add(outro.href)
  }
  return [...lista].slice(0, 50)
}

export async function consultarSafeBrowsing(
  urls: string[],
  chave = CHAVE_SAFE_BROWSING,
  tempoLimiteMs = 5000,
): Promise<ResultadoLista> {
  const entradas = variantes(urls)
  if (!chave || entradas.length === 0) return { estado: 'indisponivel' }

  const controle = new AbortController()
  const t = setTimeout(() => controle.abort(), tempoLimiteMs)
  try {
    const res = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(chave)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controle.signal,
      body: JSON.stringify({
        client: { clientId: 'antigolpe', clientVersion: '1.0' },
        threatInfo: {
          threatTypes: Object.keys(DESCRICAO),
          platformTypes: ['ANY_PLATFORM'],
          threatEntryTypes: ['URL'],
          threatEntries: entradas.map((url) => ({ url })),
        },
      }),
    })
    if (!res.ok) throw new Error(`Safe Browsing respondeu ${res.status}`)
    const dados = (await res.json()) as { matches?: { threatType: TipoAmeaca; threat: { url: string } }[] }
    const ameacas = (dados.matches ?? []).map((m) => ({ url: m.threat.url, tipo: m.threatType }))
    return ameacas.length ? { estado: 'encontrado', ameacas } : { estado: 'limpo' }
  } catch (err) {
    console.warn('[AntiGolpe] Safe Browsing indisponível:', err)
    return { estado: 'indisponivel' }
  } finally {
    clearTimeout(t)
  }
}

export function sinalDaLista(ameacas: Ameaca[]): Signal {
  const tipos = [...new Set(ameacas.map((a) => DESCRICAO[a.tipo] ?? 'site perigoso'))]
  return {
    id: 'google-safe-browsing',
    titulo: 'Denunciado pelo Google como perigoso',
    descricao: `Este endereço está na lista de sites perigosos do Google como ${tipos.join(' e ')}. O Chrome e outros navegadores bloqueiam o acesso a ele.`,
    peso: 100,
  }
}
