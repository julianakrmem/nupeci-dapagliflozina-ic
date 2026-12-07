import type { Dados, CorteKey } from './types'

export interface PontoKM {
  mes: number
  /** Persistência em %, como vem do JSON. */
  pct: number
  /** Limites do IC 95% em %, ou null quando não há como estimar (S = 100%). */
  ic: [number, number] | null
  emRisco?: number
}

export interface FaixaKM {
  pontos: PontoKM[]
  /** true quando os limites foram reconstruídos aqui; false quando vieram no JSON. */
  reconstruido: boolean
}

/**
 * Faixa de IC 95% da curva de Kaplan-Meier.
 *
 * Se o JSON já trouxer ic_inf/ic_sup, usa esses limites — são os do ajuste original.
 * Caso contrário, reconstrói: com a persistência S(t) e o número em risco n(t) de cada
 * mês, os eventos do intervalo saem por álgebra, d = n · (1 − S/S_anterior), e daí o
 * erro-padrão de Greenwood, com transformação log-log para manter os limites em (0, 1).
 *
 * É uma aproximação de tábua de vida: trata cada mês como um intervalo, e não os tempos
 * exatos de evento do ajuste original.
 */
export function faixaKM(dados: Dados, corte: CorteKey): FaixaKM {
  const km = dados[corte].persistencia_km
  const temIC = km.some((p) => p.ic_inf != null && p.ic_sup != null)

  if (temIC) {
    return {
      reconstruido: false,
      pontos: km.map((p) => ({
        mes: p.mes,
        pct: p.persistente_pct,
        emRisco: p.em_risco,
        ic: p.ic_inf != null && p.ic_sup != null ? [p.ic_inf, p.ic_sup] : null,
      })),
    }
  }

  const pontos: PontoKM[] = []
  let soma = 0
  let anterior: number | null = null

  for (const p of km) {
    const S = p.persistente_pct / 100
    const n = p.em_risco

    if (anterior == null || n == null) {
      pontos.push({ mes: p.mes, pct: p.persistente_pct, emRisco: n, ic: null })
      anterior = S
      continue
    }

    // eventos do intervalo, recuperados da queda relativa da curva
    const eventos = p.eventos ?? Math.max(0, Math.min(n * (1 - S / anterior), n - 1e-9))
    if (n - eventos > 0) soma += eventos / (n * (n - eventos))

    let ic: [number, number] | null = null
    if (S > 0 && S < 1 && soma > 0) {
      const se = Math.sqrt(soma) / Math.abs(Math.log(S))
      const inf = S ** Math.exp(1.96 * se)
      const sup = S ** Math.exp(-1.96 * se)
      if (Number.isFinite(inf) && Number.isFinite(sup)) ic = [inf * 100, sup * 100]
    }

    pontos.push({ mes: p.mes, pct: p.persistente_pct, emRisco: n, ic })
    anterior = S
  }

  return { pontos, reconstruido: true }
}
