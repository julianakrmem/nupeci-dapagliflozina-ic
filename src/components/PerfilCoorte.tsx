import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from 'recharts'
import type { Dados, Medicamento } from '../types'
import { fmtInt, fmtNum, fmtPct } from '../format'
import { INDICACOES, PREVALENCIAS } from '../labels'
import { Card, Seg, TT } from './ui'

const COR = { principal: 'var(--series-1)', sensibilidade: 'var(--series-2)' }

function LegendaCortes() {
  return (
    <div className="legend" style={{ marginBottom: 6 }}>
      <span><span className="sw" style={{ background: COR.principal }} />Principal</span>
      <span><span className="sw" style={{ background: COR.sensibilidade }} />Sensibilidade</span>
    </div>
  )
}

export function PerfilEntrada({ dados }: { dados: Dados }) {
  const idade = Object.keys(dados.principal.faixa_etaria_pct).map((f) => ({
    faixa: f === '75+' ? '75 anos ou mais' : `${f.replace('-', ' a ')} anos`,
    principal: dados.principal.faixa_etaria_pct[f],
    sensibilidade: dados.sensibilidade.faixa_etaria_pct[f],
  }))
  const num = (v: number | string | undefined) => (typeof v === 'number' ? v : null)
  const prev = PREVALENCIAS.map((p) => ({
    ...p,
    principal: num(dados.principal.resumo.prevalencia_covariaveis_pct[p.key]),
    sensibilidade: num(dados.sensibilidade.resumo.prevalencia_covariaveis_pct[p.key]),
    rotulo: p.nome + (p.poucoCaptada ? ' *' : ''),
  }))

  const tooltip = (fmt: (v: number | null) => string) => ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null
    return <TT title={label} rows={payload.map((p: any) => ({ k: p.dataKey === 'principal' ? 'Principal' : 'Sensibilidade', v: fmt(p.value), sw: p.color }))} />
  }

  return (
    <div className="grid cols-2-3">
      <Card title="Faixa etária na entrada" sub="% da coorte, por corte.">
        <LegendaCortes />
        <div style={{ height: 260 }}>
          <ResponsiveContainer>
            <BarChart data={idade} margin={{ top: 18, right: 8, left: -14, bottom: 0 }} barGap={2}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis dataKey="faixa" stroke="var(--axis)" tickLine={false} />
              <YAxis tickFormatter={(v) => `${v}%`} stroke="var(--axis)" tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={tooltip((v) => fmtPct(v))} />
              {(['principal', 'sensibilidade'] as const).map((k) => (
                <Bar key={k} dataKey={k} fill={COR[k]} radius={[4, 4, 0, 0]} maxBarSize={24}>
                  <LabelList dataKey={k} position="top" fontSize={11} fill="var(--text-secondary)" formatter={(v: unknown) => fmtNum(v as number, 0)} />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card title="Condições e tratamentos registrados na entrada" sub="% da coorte. * Comorbidades que a base quase não capta: na IC são muito mais frequentes, mas a base registra só o que passa pelo cuidado especializado (SIA/SIH). Por isso ficaram fora do modelo principal.">
        <LegendaCortes />
        <div style={{ height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={prev} layout="vertical" margin={{ top: 0, right: 40, left: 8, bottom: 0 }} barGap={2} barCategoryGap="22%">
              <CartesianGrid horizontal={false} stroke="var(--grid)" />
              <XAxis type="number" tickFormatter={(v) => `${v}%`} stroke="var(--axis)" tickLine={false} />
              <YAxis type="category" dataKey="rotulo" width={236} stroke="var(--axis)" tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={tooltip((v) => (v == null ? 'suprimido (< 10)' : fmtPct(v)))} />
              {(['principal', 'sensibilidade'] as const).map((k) => (
                <Bar key={k} dataKey={k} fill={COR[k]} radius={[0, 4, 4, 0]} maxBarSize={12}>
                  <LabelList dataKey={k} position="right" fontSize={11} fill="var(--text-secondary)" formatter={(v: unknown) => (v == null ? '<10 pac.' : fmtNum(v as number, 1))} />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}

const CLASSE = (m: string) =>
  /SACUBITRIL/.test(m) ? 'Sacubitril/valsartana'
    : /ATORVASTATINA|CIPROFIBRATO/.test(m) ? 'Hipolipemiantes'
      : /FORMOTEROL|BUDESONIDA|UMECLID|TIOTR/.test(m) ? 'Inalatórios'
        : 'Outros'

export function Medicamentos({ dados }: { dados: Dados }) {
  const [busca, setBusca] = useState('')
  const [classe, setClasse] = useState('Todas')
  const [ordem, setOrdem] = useState<{ col: keyof Medicamento; desc: boolean }>({ col: 'pacientes', desc: true })
  const meds = dados.medicamentos_ceaf_coorte
  const classes = ['Todas', ...new Set(meds.map((m) => CLASSE(m.medicamento)))]
  const max = Math.max(...meds.map((m) => m.pct_coorte))

  const rows = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return meds
      .filter((m) => (classe === 'Todas' || CLASSE(m.medicamento) === classe) && (!q || m.medicamento.toLowerCase().includes(q)))
      .sort((a, b) => {
        const va = a[ordem.col] ?? -1, vb = b[ordem.col] ?? -1
        const r = va < vb ? -1 : va > vb ? 1 : 0
        return ordem.desc ? -r : r
      })
  }, [meds, busca, classe, ordem])

  const porClasse = classes.slice(1).map((c) => ({ c, n: meds.filter((m) => CLASSE(m.medicamento) === c).length }))
  const th = (col: keyof Medicamento, label: string, num = true) => (
    <th className={`sortable ${num ? 'num' : ''}`} onClick={() => setOrdem((o) => ({ col, desc: o.col === col ? !o.desc : true }))}>
      {label}{ordem.col === col ? (ordem.desc ? ' ↓' : ' ↑') : ''}
    </th>
  )

  return (
    <Card
      title="O que mais a base enxerga de medicamentos"
      sub="Outros medicamentos do Componente Especializado dispensados à coorte principal (pacientes distintos; apresentações com pelo menos 10 pacientes). Betabloqueador, IECA/BRA, espironolactona e furosemida são retirados na UBS ou na Farmácia Popular e não aparecem."
      controls={
        <>
          <input type="search" placeholder="Buscar medicamento…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <select value={classe} onChange={(e) => setClasse(e.target.value)} aria-label="Classe">
            {classes.map((c) => <option key={c}>{c}{c !== 'Todas' ? ` (${porClasse.find((p) => p.c === c)?.n})` : ''}</option>)}
          </select>
        </>
      }
    >
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {th('medicamento', 'Medicamento', false)}
              <th>Classe</th>
              {th('ate_entrada', 'Até a entrada')}
              {th('depois_entrada', 'Depois da entrada')}
              {th('pacientes', 'Pacientes')}
              {th('pct_coorte', '% da coorte')}
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.proc_id}>
                <td style={{ maxWidth: 420 }}>{m.medicamento.toLowerCase().replace(/^./, (c) => c.toUpperCase())}</td>
                <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{CLASSE(m.medicamento)}</td>
                <td className={`num ${m.ate_entrada == null ? 'sup' : ''}`}>{m.ate_entrada == null ? '<10' : fmtInt(m.ate_entrada)}</td>
                <td className={`num ${m.depois_entrada == null ? 'sup' : ''}`}>{m.depois_entrada == null ? '<10' : fmtInt(m.depois_entrada)}</td>
                <td className="num">{fmtInt(m.pacientes)}</td>
                <td className="num">
                  <div className="bar-cell">
                    <span className="b" style={{ width: `${(m.pct_coorte / max) * 90}px` }} />
                    <span style={{ minWidth: 44 }}>{fmtPct(m.pct_coorte)}</span>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="sup">Nenhum medicamento encontrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export function Indicacoes({ dados }: { dados: Dados }) {
  const [modo, setModo] = useState<'abs' | 'pct'>('abs')
  const anos = [...new Set(dados.dapa_pacientes_ano_indicacao.map((d) => d.ano))].sort()
  const inds = ['E11', 'I50', 'N18']
  const cores: Record<string, string> = { E11: 'var(--series-1)', I50: 'var(--series-2)', N18: 'var(--series-3)' }
  const data = anos.map((ano) => {
    const row: Record<string, number | null> & { ano: number } = { ano }
    const tot = inds.reduce((s, i) => s + (dados.dapa_pacientes_ano_indicacao.find((d) => d.ano === ano && d.ind === i)?.n ?? 0), 0)
    inds.forEach((i) => {
      const r = dados.dapa_pacientes_ano_indicacao.find((d) => d.ano === ano && d.ind === i)
      row[`${i}_raw`] = r ? r.n : undefined as any
      const n = r?.n ?? 0
      row[i] = modo === 'abs' ? n : tot ? (n / tot) * 100 : 0
    })
    return row
  })
  return (
    <Card
      title="Dapagliflozina no SUS é sobretudo para diabetes"
      sub="Pacientes com dispensação no ano, pelo CID da APAC. Células com menos de 10 pacientes suprimidas."
      controls={<Seg value={modo} onChange={setModo} label="Escala" options={[{ value: 'abs', label: 'Pacientes' }, { value: 'pct', label: '% do ano' }]} />}
    >
      <div className="legend" style={{ marginBottom: 6 }}>
        {inds.map((i) => <span key={i}><span className="sw" style={{ background: cores[i] }} />{INDICACOES[i]}</span>)}
      </div>
      <div style={{ height: 280 }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="ano" stroke="var(--axis)" tickLine={false} />
            <YAxis stroke="var(--axis)" tickLine={false} axisLine={false} width={56}
              domain={modo === 'pct' ? [0, 100] : [0, 'auto']}
              tickFormatter={(v) => (modo === 'pct' ? `${v}%` : v >= 1000 ? `${v / 1000} mil` : v)} />
            <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null
              const d = payload[0].payload as any
              return <TT title={String(label)} rows={inds.map((i) => ({
                k: INDICACOES[i], sw: cores[i],
                v: d[`${i}_raw`] === undefined ? 'sem registro' : d[`${i}_raw`] == null ? 'suprimido' : `${fmtInt(d[`${i}_raw`])}${modo === 'pct' ? ` (${fmtPct(d[i])})` : ''}`,
              }))} />
            }} />
            {inds.map((i, idx) => (
              <Bar key={i} dataKey={i} stackId="a" fill={cores[i]} maxBarSize={56} stroke="var(--surface-1)" strokeWidth={idx ? 2 : 0}
                radius={idx === inds.length - 1 ? [4, 4, 0, 0] : 0} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="note">A indicação para IC (I50) aparece de fato a partir de 11/2024. Em 2025 foram {fmtInt(dados.dapa_pacientes_ano_indicacao.find((d) => d.ano === 2025 && d.ind === 'I50')?.n)} pacientes com I50.</p>
    </Card>
  )
}
