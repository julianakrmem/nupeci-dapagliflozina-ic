import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import type { Dados, CorteKey } from '../types'
import { fmtInt, fmtPct, fmtMesLongo } from '../format'
import { Card, Seg, TT, Termo } from './ui'

export function KMChart({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const [zoom, setZoom] = useState<'zoom' | 'full'>('zoom')
  const [mostrar, setMostrar] = useState<'ambos' | 'atual'>('ambos')
  const km6 = dados[corte].persistencia_km.find((x) => x.mes === 6)

  const data = useMemo(() => {
    const meses = new Set<number>()
    dados.principal.persistencia_km.forEach((p) => meses.add(p.mes))
    dados.sensibilidade.persistencia_km.forEach((p) => meses.add(p.mes))
    return [...meses].sort((a, b) => a - b).map((mes) => {
      const p = dados.principal.persistencia_km.find((x) => x.mes === mes)
      const s = dados.sensibilidade.persistencia_km.find((x) => x.mes === mes)
      return { mes, principal: p?.persistente_pct, sensibilidade: s?.persistente_pct, rP: p?.em_risco, rS: s?.em_risco }
    })
  }, [dados])

  const series = [
    { key: 'principal' as const, color: 'var(--series-1)', nome: `Principal (até ${fmtMesLongo(dados.principal.fim_dos_dados)})` },
    { key: 'sensibilidade' as const, color: 'var(--series-2)', nome: `Sensibilidade (até ${fmtMesLongo(dados.sensibilidade.fim_dos_dados)})` },
  ].filter((s) => mostrar === 'ambos' || s.key === corte)

  return (
    <Card
      title="Persistência na dispensação — que não é o mesmo que adesão"
      sub={
        <>
          Proporção que segue <strong>retirando</strong> dapagliflozina pelo Componente Especializado (
          <Termo explica="Método que estima a proporção livre do evento ao longo do tempo, aproveitando também quem foi acompanhado por pouco tempo.">Kaplan-Meier</Termo>
          ; interrupção = 3 meses seguidos sem retirada). Passe o mouse para ver os pacientes em risco.
        </>
      }
      controls={
        <>
          <Seg value={mostrar} onChange={setMostrar} label="Curvas" options={[{ value: 'ambos', label: 'Os dois cortes' }, { value: 'atual', label: 'Só o selecionado' }]} />
          <Seg value={zoom} onChange={setZoom} label="Eixo" options={[{ value: 'zoom', label: '80–100%' }, { value: 'full', label: '0–100%' }]} />
        </>
      }
    >
      <div className="legend" style={{ marginBottom: 8 }}>
        {series.map((s) => (
          <span key={s.key}><span className="sw line" style={{ background: s.color }} />{s.nome}{s.key === corte && mostrar === 'ambos' ? ' · selecionado' : ''}</span>
        ))}
      </div>
      <div style={{ height: 300 }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 24, bottom: 4, left: -8 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="mes" type="number" domain={[0, 6]} ticks={[0, 1, 2, 3, 4, 5, 6]} tickFormatter={(m) => `${m}m`} stroke="var(--axis)" tickLine={false} />
            <YAxis domain={zoom === 'zoom' ? [80, 100] : [0, 100]} tickFormatter={(v) => `${v}%`} stroke="var(--axis)" tickLine={false} axisLine={false} width={52} />
            {zoom === 'zoom' && <ReferenceLine y={80} stroke="var(--axis)" />}
            <Tooltip
              cursor={{ stroke: 'var(--axis)', strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as (typeof data)[number]
                return (
                  <TT
                    title={`Mês ${label}`}
                    rows={series.flatMap((s) => {
                      const v = d[s.key]
                      const r = s.key === 'principal' ? d.rP : d.rS
                      if (v == null) return [{ k: s.key === 'principal' ? 'Principal' : 'Sensibilidade', v: 'sem evento novo', sw: s.color, swClass: 'line' }]
                      return [
                        { k: s.key === 'principal' ? 'Principal' : 'Sensibilidade', v: fmtPct(v), sw: s.color, swClass: 'line' },
                        ...(r ? [{ k: '  em risco', v: fmtInt(r) }] : []),
                      ]
                    })}
                  />
                )
              }}
            />
            {series.map((s) => (
              <Line
                key={s.key}
                dataKey={s.key}
                type="stepAfter"
                connectNulls
                stroke={s.color}
                strokeWidth={s.key === corte ? 2.5 : 2}
                strokeOpacity={s.key === corte || mostrar === 'atual' ? 1 : 0.55}
                dot={{ r: 4, fill: s.color, stroke: 'var(--surface-1)', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: s.color, stroke: 'var(--surface-1)', strokeWidth: 2 }}
                isAnimationActive
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {km6 && (
        <p className="prose" style={{ marginTop: 12 }}>
          <strong>A estimativa de 6 meses se apoia em poucos pacientes.</strong> Os {fmtPct((km6.persistente_pct))} aos 6 meses no corte
          {corte === 'principal' ? ' principal' : ' de sensibilidade'} são calculados com {fmtInt(km6.em_risco)} pacientes ainda em risco
          naquele mês — contra {fmtInt(dados[corte].resumo.n_coorte)} no início. A coorte é recente, então a curva fica cada vez mais
          incerta à direita, e os dados agregados não trazem o intervalo de confiança da estimativa.
        </p>
      )}
      {km6 && (
        <p className="prose" style={{ marginTop: 10 }}>
          <strong>Persistência não é adesão.</strong> O que a curva mede é a retirada do medicamento na farmácia do Componente
          Especializado. Não há como saber se o paciente tomou o comprimido, e dispensações pela Farmácia Popular ou compra no
          varejo não aparecem aqui — parte das interrupções pode ser troca de canal, e não abandono do tratamento.
        </p>
      )}
      <p className="note">
        Quem não interrompeu é{' '}
        <Termo explica="Sair do acompanhamento sem ter interrompido: o paciente entra no cálculo até o ponto em que foi observado e sai depois dele.">censurado</Termo>{' '}
        3 meses antes do fim dos dados, último ponto em que uma interrupção ainda podia ser vista.
        A queda maior no corte até 10/2025 é compatível com meses finais incompletos, que criam interrupções falsas — por isso o corte principal termina em 08/2025.
        {zoom === 'zoom' && ' Eixo vertical ampliado (começa em 80%).'}
      </p>
    </Card>
  )
}
