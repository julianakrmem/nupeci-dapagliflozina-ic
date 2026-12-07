import { useCallback, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from 'recharts'
import type { Dados, CorteKey, GrupoRow } from '../types'
import { fmtInt, fmtNum, fmtPct, fmtMesLongo } from '../format'
import { REGIOES, UF_GRID, UF_NOME, UF_REGIAO, CORTE_NOME } from '../labels'
import { AlertIcon, Card, Seg, TT } from './ui'

type Metrica = 'inicios2025' | 'pacientes' | 'pct'
const SEQ = ['var(--seq-1)', 'var(--seq-2)', 'var(--seq-3)', 'var(--seq-4)', 'var(--seq-5)']
const SEQ_TXT = ['#0b0b0b', '#0b0b0b', '#0b0b0b', '#ffffff', '#ffffff']

function quantis(vals: number[], k = 5) {
  const s = [...vals].sort((a, b) => a - b)
  if (!s.length) return []
  return Array.from({ length: k - 1 }, (_, i) => s[Math.floor(((i + 1) / k) * s.length)] ?? s[s.length - 1])
}

export function Geografia({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const [metrica, setMetrica] = useState<Metrica>('inicios2025')
  const [regiao, setRegiao] = useState<string | null>(null)
  const [uf, setUf] = useState<string | null>(null)
  const [mostrarSup, setMostrarSup] = useState(false)
  const [ordem, setOrdem] = useState<{ col: keyof GrupoRow; desc: boolean }>({ col: 'n', desc: true })

  const c = dados[corte]
  const ufRows = useMemo(() => Object.fromEntries(c.por_uf.map((r) => [r.uf_residencia!, r])), [c])
  const porAno = dados.inicios_ic_uf_ano
  const inicios = useCallback(
    (ano: number) => Object.fromEntries(porAno.filter((r) => r.ano === ano).map((r) => [r.uf_residencia, r.n])),
    [porAno],
  )
  const ini2025 = useMemo(() => inicios(2025), [inicios])
  const ini2024 = useMemo(() => inicios(2024), [inicios])

  const valor = (u: string): { v: number | null; estado: 'ok' | 'sup' | 'sem' } => {
    if (metrica === 'inicios2025') {
      if (!(u in ini2025)) return { v: null, estado: 'sem' }
      return ini2025[u] == null ? { v: null, estado: 'sup' } : { v: ini2025[u], estado: 'ok' }
    }
    const r = ufRows[u]
    if (!r) return { v: null, estado: 'sem' }
    const v = metrica === 'pacientes' ? r.n : r.pct_interrup
    return v == null ? { v: null, estado: 'sup' } : { v, estado: 'ok' }
  }

  const valores = Object.keys(UF_GRID).map(valor).filter((x) => x.estado === 'ok').map((x) => x.v!)
  const cortes = quantis(valores)
  const bin = (v: number) => cortes.filter((q) => v >= q).length
  const fmtV = (v: number | null) => (metrica === 'pct' ? fmtPct(v) : fmtInt(v))
  const nomeMetrica = { inicios2025: 'Inícios com CID I50 em 2025', pacientes: `Pacientes na coorte (${CORTE_NOME[corte].toLowerCase()})`, pct: `% que interrompeu (${CORTE_NOME[corte].toLowerCase()})` }[metrica]

  const T = 50, G = 4
  const W = 6 * (T + G), H = 9 * (T + G)
  const [hover, setHover] = useState<string | null>(null)
  const foco = hover ?? uf

  const regData = ['N', 'NE', 'CO', 'SE', 'S'].map((r) => {
    const p = dados.principal.por_regiao.find((x) => x.regiao === r)
    const s = dados.sensibilidade.por_regiao.find((x) => x.regiao === r)
    return { regiao: r, nome: REGIOES[r], principal: p?.pct_interrup ?? null, sensibilidade: s?.pct_interrup ?? null, p, s }
  })
  const norteS = dados.sensibilidade.por_regiao.find((x) => x.regiao === 'N')
  const outras = dados.sensibilidade.por_regiao.filter((x) => x.regiao !== 'N' && x.n)
  const pctOutras = outras.reduce((s, x) => s + (x.interromperam ?? 0), 0) / outras.reduce((s, x) => s + (x.n ?? 0), 0) * 100

  const tabela = useMemo(() => {
    let rows = c.por_uf.filter((r) => (mostrarSup || r.n != null) && (!regiao || r.regiao === regiao))
    rows = [...rows].sort((a, b) => {
      const va = a[ordem.col], vb = b[ordem.col]
      if (va == null && vb == null) return 0
      if (va == null) return 1
      if (vb == null) return -1
      const r = va < vb ? -1 : va > vb ? 1 : 0
      return ordem.desc ? -r : r
    })
    return rows
  }, [c, mostrarSup, regiao, ordem])

  const th = (col: keyof GrupoRow, label: string, num = true) => (
    <th className={`sortable ${num ? 'num' : ''}`} onClick={() => setOrdem((o) => ({ col, desc: o.col === col ? !o.desc : true }))}>
      {label}{ordem.col === col ? (ordem.desc ? ' ↓' : ' ↑') : ''}
    </th>
  )

  const detalhe = foco ? (() => {
    const p = dados.principal.por_uf.find((x) => x.uf_residencia === foco)
    const s = dados.sensibilidade.por_uf.find((x) => x.uf_residencia === foco)
    const sup = (r: GrupoRow | undefined, k: keyof GrupoRow) => (!r ? 'sem registro' : r[k] == null ? 'suprimido' : k === 'pct_interrup' ? fmtPct(r[k] as number) : fmtInt(r[k] as number))
    return (
      <div className="detail-card">
        <h3>{UF_NOME[foco]} ({foco})</h3>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Região {REGIOES[UF_REGIAO[foco]]}</div>
        <dl>
          <dt>Inícios IC 2024</dt><dd>{foco in ini2024 ? (ini2024[foco] == null ? 'suprimido' : fmtInt(ini2024[foco])) : '—'}</dd>
          <dt>Inícios IC 2025</dt><dd>{foco in ini2025 ? (ini2025[foco] == null ? 'suprimido' : fmtInt(ini2025[foco])) : '—'}</dd>
          <dt>Coorte principal</dt><dd>{sup(p, 'n')}</dd>
          <dt>  % interrupção</dt><dd>{sup(p, 'pct_interrup')}</dd>
          <dt>Coorte sensibilidade</dt><dd>{sup(s, 'n')}</dd>
          <dt>  % interrupção</dt><dd>{sup(s, 'pct_interrup')}</dd>
        </dl>
      </div>
    )
  })() : (
    <div className="detail-card" style={{ color: 'var(--text-secondary)' }}>
      Passe o mouse ou clique em uma UF para ver os números dos dois cortes. Clique numa barra de região para destacá-la.
    </div>
  )

  return (
    <>
      <div className="grid cols-3-2">
        <Card
          title="Onde estão os pacientes"
          sub={`${nomeMetrica}. Mapa em grade: cada quadrado é uma UF, na posição aproximada.`}
          controls={
            <Seg value={metrica} onChange={setMetrica} label="Métrica" options={[
              { value: 'inicios2025', label: 'Inícios 2025' },
              { value: 'pacientes', label: 'Coorte' },
              { value: 'pct', label: '% interrupção' },
            ]} />
          }
        >
          <div className="map-layout">
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxHeight: 470 }} role="img" aria-label={`Mapa em grade do Brasil: ${nomeMetrica}`}>
              <defs>
                <pattern id="hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                  <rect width="6" height="6" fill="var(--surface-2)" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="var(--hatch)" strokeWidth="2" />
                </pattern>
              </defs>
              {Object.entries(UF_GRID).map(([u, [cx, cy]]) => {
                const { v, estado } = valor(u)
                const b = v != null ? bin(v) : -1
                const fill = estado === 'ok' ? SEQ[b] : estado === 'sup' ? 'url(#hatch)' : 'var(--surface-2)'
                const txt = estado === 'ok' ? SEQ_TXT[b] : 'var(--text-secondary)'
                const dim = regiao && UF_REGIAO[u] !== regiao
                const sel = uf === u
                return (
                  <g
                    key={u}
                    className="tile"
                    transform={`translate(${cx * (T + G)},${cy * (T + G)})`}
                    opacity={dim ? 0.25 : 1}
                    tabIndex={0}
                    role="button"
                    aria-label={`${UF_NOME[u]}: ${estado === 'ok' ? fmtV(v) : estado === 'sup' ? 'suprimido' : 'sem registro'}`}
                    onMouseEnter={() => setHover(u)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(u)}
                    onBlur={() => setHover(null)}
                    onClick={() => setUf(sel ? null : u)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setUf(sel ? null : u) } }}
                  >
                    <rect width={T} height={T} rx={7} fill={fill} stroke={sel || hover === u ? 'var(--text-primary)' : 'var(--border)'} strokeWidth={sel ? 2.5 : hover === u ? 1.5 : 1} />
                    <text x={T / 2} y={estado === 'ok' ? 21 : 29} textAnchor="middle" fontSize={13} fontWeight={650} fill={txt}>{u}</text>
                    {estado === 'ok' && (
                      <text x={T / 2} y={37} textAnchor="middle" fontSize={10.5} fill={txt}>
                        {metrica === 'pct' ? fmtNum(v, 1) : v! >= 1000 ? `${fmtNum(v! / 1000, 1)}k` : fmtInt(v)}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
            <div>
              {detalhe}
              <div style={{ marginTop: 14, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Escala (quintis)
                <div className="scale">{SEQ.map((c) => <span key={c} style={{ background: c }} />)}</div>
                <div className="scale-labels"><span>{fmtV(Math.min(...valores))}</span><span>{fmtV(Math.max(...valores))}</span></div>
                <div className="legend" style={{ marginTop: 10, flexDirection: 'column', gap: 6 }}>
                  <span><svg width="14" height="14"><rect width="14" height="14" rx="3" fill="url(#hatch)" stroke="var(--border)" /></svg>Suprimido (célula &lt; 10)</span>
                  <span><span className="sw" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }} />Sem registro</span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card
          title="A diferença regional supera qualquer característica do paciente"
          sub="% que interrompeu (3 meses seguidos sem retirada). Clique numa região para filtrar o mapa e a tabela."
        >
          <div className="legend" style={{ marginBottom: 6 }}>
            <span><span className="sw" style={{ background: 'var(--series-1)' }} />Principal (até {fmtMesLongo(dados.principal.fim_dos_dados)})</span>
            <span><span className="sw" style={{ background: 'var(--series-2)' }} />Sensibilidade (até {fmtMesLongo(dados.sensibilidade.fim_dos_dados)})</span>
          </div>
          <div style={{ height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={regData} layout="vertical" margin={{ top: 4, right: 44, bottom: 0, left: 8 }} barGap={2} barCategoryGap="24%"
                onClick={(e) => {
                  const idx = e?.activeTooltipIndex
                  const r = idx != null ? regData[Number(idx)]?.regiao : null
                  if (r) { setRegiao((cur) => (cur === r ? null : r)); setUf(null) }
                }}>
                <CartesianGrid horizontal={false} stroke="var(--grid)" />
                <XAxis type="number" domain={[0, (m: number) => Math.ceil((m + 4) / 10) * 10]} tickFormatter={(v) => `${v}%`} stroke="var(--axis)" tickLine={false} />
                <YAxis type="category" dataKey="nome" width={92} stroke="var(--axis)" tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'var(--surface-2)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload as (typeof regData)[number]
                    const linha = (r: GrupoRow | undefined) => (r?.n == null ? 'suprimido' : `${fmtPct(r.pct_interrup)} · ${fmtInt(r.interromperam)} de ${fmtInt(r.n)}`)
                    return <TT title={`${d.nome} — clique para filtrar`} rows={[
                      { k: 'Principal', v: linha(d.p), sw: 'var(--series-1)' },
                      { k: 'Sensibilidade', v: linha(d.s), sw: 'var(--series-2)' },
                    ]} />
                  }}
                />
                {(['principal', 'sensibilidade'] as const).map((k) => (
                  <Bar key={k} dataKey={k} fill={k === 'principal' ? 'var(--series-1)' : 'var(--series-2)'} radius={[0, 4, 4, 0]} maxBarSize={14} style={{ cursor: 'pointer' }}>
                    {regData.map((d) => <Cell key={d.regiao} fillOpacity={regiao && regiao !== d.regiao ? 0.25 : 1} />)}
                    <LabelList dataKey={k} position="right" fontSize={11} fill="var(--text-secondary)" formatter={(v: unknown) => (v == null ? 'supr.' : fmtNum(v as number, 1))} />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          {norteS?.n != null && (
            <div className="alert" style={{ marginTop: 10 }}>
              <AlertIcon />
              <div>
                <strong>Sinal para investigar: região Norte</strong>
                Na sensibilidade, {fmtPct(norteS.pct_interrup)} dos {fmtInt(norteS.n)} pacientes do Norte interromperam, contra {fmtPct(pctOutras)} nas demais regiões.
                São poucos pacientes e as UFs ficam suprimidas: o padrão sugere um problema local de serviço ou abastecimento, a checar com a assistência farmacêutica estadual — não um risco do paciente.
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card
        title={`Interrupção por UF — corte ${CORTE_NOME[corte].toLowerCase()} (até ${fmtMesLongo(c.fim_dos_dados)})`}
        sub="Só UFs com pelo menos 10 pacientes que interromperam e 10 que persistiram; as demais ficam suprimidas (inclusive por supressão complementar). Clique no cabeçalho para ordenar."
        controls={
          <>
            {regiao && <button className="chip" onClick={() => setRegiao(null)}>Região: {REGIOES[regiao]} ✕</button>}
            <label className="check"><input type="checkbox" checked={mostrarSup} onChange={(e) => setMostrarSup(e.target.checked)} />Mostrar UFs suprimidas</label>
          </>
        }
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {th('uf_residencia', 'UF', false)}
                {th('regiao', 'Região', false)}
                {th('n', 'Pacientes')}
                {th('interromperam', 'Interromperam')}
                {th('seguimento_mediano', 'Seguimento mediano (meses)')}
                {th('pct_interrup', '% interrupção')}
              </tr>
            </thead>
            <tbody>
              {tabela.map((r) => {
                const max = Math.max(...c.por_uf.map((x) => x.pct_interrup ?? 0))
                return (
                  <tr key={r.uf_residencia} className={uf === r.uf_residencia ? 'sel' : ''} onClick={() => setUf(r.uf_residencia === uf ? null : r.uf_residencia!)} style={{ cursor: 'pointer' }}>
                    <td><strong>{r.uf_residencia}</strong> <span style={{ color: 'var(--text-secondary)' }}>{UF_NOME[r.uf_residencia!]}</span></td>
                    <td>{REGIOES[r.regiao]}</td>
                    {r.n == null ? (
                      <td className="num sup" colSpan={4}>suprimido</td>
                    ) : (
                      <>
                        <td className="num">{fmtInt(r.n)}</td>
                        <td className="num">{fmtInt(r.interromperam)}</td>
                        <td className="num">{fmtNum(r.seguimento_mediano, 0)}</td>
                        <td className="num">
                          <div className="bar-cell">
                            <span className="b" style={{ width: `${((r.pct_interrup ?? 0) / max) * 80}px` }} />
                            <span style={{ minWidth: 44 }}>{fmtPct(r.pct_interrup)}</span>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                )
              })}
              {!tabela.length && <tr><td colSpan={6} className="sup">Nenhuma UF com dados não suprimidos nesta seleção.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
