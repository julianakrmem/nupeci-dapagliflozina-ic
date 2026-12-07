import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceArea } from 'recharts'
import type { Dados, CorteKey } from '../types'
import { addMeses, fmtInt, fmtMes, fmtMesLongo } from '../format'
import { Card, Seg, TT } from './ui'

/** Janela de entrada: até fim_dos_dados − 4 meses (GAP de 3 meses + 1). A soma confere com n_coorte. */
export function janelaEntrada(fim: string) {
  return addMeses(fim, -4)
}

export function MonthlyStarts({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const [modo, setModo] = useState<'mensal' | 'acumulado'>('mensal')
  const fim = dados[corte].fim_dos_dados
  const ultEntrada = janelaEntrada(fim)
  const primeiro = dados.inicios_ic_por_mes[0]?.mes

  const data = useMemo(() => {
    let acc = 0
    return dados.inicios_ic_por_mes.map((d) => {
      acc += d.n
      return {
        ...d,
        valor: modo === 'mensal' ? d.n : acc,
        acc,
        incompleto: d.mes > fim,
        naCoorte: d.mes <= ultEntrada,
      }
    })
  }, [dados, modo, fim, ultEntrada])

  const somaJanela = data.filter((d) => d.naCoorte).reduce((s, d) => s + d.n, 0)

  return (
    <Card
      title="O acesso para IC começou em 11/2024 e cresceu rápido em 2025"
      sub="Novos usuários de dapagliflozina com CID I50 na primeira APAC, por mês. Barras escuras: meses que entram na coorte do corte selecionado."
      controls={<Seg value={modo} onChange={setModo} label="Modo" options={[{ value: 'mensal', label: 'Mensal' }, { value: 'acumulado', label: 'Acumulado' }]} />}
    >
      <div className="legend" style={{ marginBottom: 8 }}>
        <span><span className="sw" style={{ background: 'var(--series-1)' }} />Entram na coorte ({fmtMesLongo(primeiro)}–{fmtMesLongo(ultEntrada)}: {fmtInt(somaJanela)} pacientes)</span>
        <span><span className="sw" style={{ background: 'var(--seq-2)' }} />Fora da janela de entrada</span>
        <span><span className="sw" style={{ background: 'var(--muted-fill)' }} />Depois de {fmtMesLongo(fim)}: possivelmente incompleto</span>
      </div>
      <div style={{ height: 280 }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: -6 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="mes" tickFormatter={fmtMes} stroke="var(--axis)" tickLine={false} interval={0} angle={-35} textAnchor="end" height={44} />
            <YAxis stroke="var(--axis)" tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={(v) => fmtInt(v)} width={54} />
            <ReferenceArea x1={primeiro} x2={ultEntrada} fill="var(--series-1)" fillOpacity={0.05} />
            <Tooltip
              cursor={{ fill: 'var(--surface-2)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as (typeof data)[number]
                return (
                  <TT
                    title={fmtMesLongo(d.mes)}
                    rows={[
                      { k: 'Novos usuários no mês', v: fmtInt(d.n) },
                      { k: 'Acumulado', v: fmtInt(d.acc) },
                      { k: 'Situação', v: d.incompleto ? 'possivelmente incompleto' : d.naCoorte ? 'na coorte' : 'fora da janela' },
                    ]}
                  />
                )
              }}
            />
            <Bar dataKey="valor" radius={[4, 4, 0, 0]} maxBarSize={24}>
              {data.map((d) => (
                <Cell key={d.mes} fill={d.incompleto ? 'var(--muted-fill)' : d.naCoorte ? 'var(--series-1)' : 'var(--seq-2)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="note">A entrada na coorte exige seguimento mínimo: o início precisa ocorrer até 4 meses antes do fim dos dados (janela de 3 meses para definir interrupção + 1).</p>
    </Card>
  )
}
