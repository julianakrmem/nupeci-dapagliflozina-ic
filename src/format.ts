const nf = (d: number) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })

export const fmtInt = (n: number | null | undefined) =>
  n == null ? '—' : Math.round(n).toLocaleString('pt-BR')

export const fmtNum = (n: number | null | undefined, d = 1) => (n == null ? '—' : nf(d).format(n))

export const fmtPct = (n: number | null | undefined, d = 1) => (n == null ? '—' : `${nf(d).format(n)}%`)

export const fmtP = (p: number) => (p < 0.001 ? '< 0,001' : nf(3).format(p))

export const fmtMes = (ym: string) => {
  const [y, m] = ym.split('-')
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return `${nomes[Number(m) - 1]}/${y.slice(2)}`
}

export const fmtMesLongo = (ym: string) => {
  const [y, m] = ym.split('-')
  return `${m}/${y}`
}

/** Soma meses a 'AAAA-MM' */
export const addMeses = (ym: string, k: number) => {
  const [y, m] = ym.split('-').map(Number)
  const t = y * 12 + (m - 1) + k
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}
