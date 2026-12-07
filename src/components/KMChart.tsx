import { useMemo, useState } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import type { Dados, CorteKey } from '../types'
import { fmtInt, fmtPct, fmtMesLongo } from '../format'
import { Card, Seg, TT, Termo } from './ui'
import { faixaKM } from '../km'

export function KMChart({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const [zoom, setZoom] = useState<'zoom' | 'full'>('zoom')
  const [mostrar, setMostrar] = useState<'ambos' | 'atual'>('ambos')
  const km6 = dados[corte].persistencia_km.find((x) => x.mes === 6)

  const faixas = useMemo(
    () => ({ principal: faixaKM(dados, 'principal'), sensibilidade: faixaKM(dados, 'sensibilidade') }),
    [dados],
  )

  const data = useMemo(() => {
    const meses = new Set<number>()
    faixas.principal.pontos.forEach((p) => meses.add(p.mes))
    faixas.sensibilidade.pontos.forEach((p) => meses.add(p.mes))
    const linhas = [...meses].sort((a, b) => a - b).map((mes) => {
      const p = faixas.principal.pontos.find((x) => x.mes === mes)
      const s = faixas.sensibilidade.pontos.find((x) => x.mes === mes)
      return {
        mes,
        principal: p?.pct, sensibilidade: s?.pct,
        rP: p?.emRisco, rS: s?.emRisco,
        faixaPrincipal: p?.ic ?? undefined,
        faixaSensibilidade: s?.ic ?? undefined,
        terminal: false,
      }
    })
    // Repete o último ponto meio mês adiante: numa curva em degrau, o último patamar
    // (e a faixa mais larga, que é justamente a dos 6 meses) teria largura zero sem ele.
    const ultimo = linhas[linhas.length - 1]
    return ultimo ? [...linhas, { ...ultimo, mes: ultimo.mes + 0.5, terminal: true }] : linhas
  }, [faixas])

  const mesMax = data.length ? data[data.length - 1].mes : 6

  const reconstruido = faixas[corte].reconstruido
  const ic3 = faixas[corte].pontos.find((p) => p.mes === 3)?.ic
  const ic6 = faixas[corte].pontos.find((p) => p.mes === 6)?.ic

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
          <ComposedChart data={data} margin={{ top: 10, right: 24, bottom: 4, left: -8 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="mes" type="number" domain={[0, mesMax]} ticks={[0, 1, 2, 3, 4, 5, 6]} tickFormatter={(m) => `${m}m`} stroke="var(--axis)" tickLine={false} />
            <YAxis
              domain={zoom === 'zoom' ? [80, 100] : [0, 100]}
              ticks={zoom === 'zoom' ? [80, 85, 90, 95, 100] : [0, 25, 50, 75, 100]}
              allowDataOverflow
              tickFormatter={(v) => `${v}%`}
              stroke="var(--axis)" tickLine={false} axisLine={false} width={52}
            />
            {zoom === 'zoom' && <ReferenceLine y={80} stroke="var(--axis)" />}
            <Tooltip
              cursor={{ stroke: 'var(--axis)', strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as (typeof data)[number]
                if (d.terminal) return null
                return (
                  <TT
                    title={`Mês ${label}`}
                    rows={series.flatMap((s) => {
                      const v = d[s.key]
                      const r = s.key === 'principal' ? d.rP : d.rS
                      if (v == null) return [{ k: s.key === 'principal' ? 'Principal' : 'Sensibilidade', v: 'sem evento novo', sw: s.color, swClass: 'line' }]
                      const ic = s.key === 'principal' ? d.faixaPrincipal : d.faixaSensibilidade
                      return [
                        { k: s.key === 'principal' ? 'Principal' : 'Sensibilidade', v: fmtPct(v), sw: s.color, swClass: 'line' },
                        ...(ic ? [{ k: '  IC 95%', v: `${fmtPct(ic[0])} – ${fmtPct(ic[1])}` }] : []),
                        ...(r ? [{ k: '  em risco', v: fmtInt(r) }] : []),
                      ]
                    })}
                  />
                )
              }}
            />
            {series.map((s) => (
              <Area
                key={`faixa-${s.key}`}
                dataKey={s.key === 'principal' ? 'faixaPrincipal' : 'faixaSensibilidade'}
                type="stepAfter"
                connectNulls
                stroke="none"
                fill={s.color}
                fillOpacity={s.key === corte || mostrar === 'atual' ? 0.16 : 0.08}
                activeDot={false}
                isAnimationActive={false}
                legendType="none"
              />
            ))}
            {series.map((s) => (
              <Line
                key={s.key}
                dataKey={s.key}
                type="stepAfter"
                connectNulls
                stroke={s.color}
                strokeWidth={s.key === corte ? 2.5 : 2}
                strokeOpacity={s.key === corte || mostrar === 'atual' ? 1 : 0.55}
                dot={(props: { cx?: number; cy?: number; payload?: { terminal?: boolean }; index?: number }) =>
                  props.payload?.terminal || props.cx == null || props.cy == null
                    ? <g key={`sem-${s.key}-${props.index}`} />
                    : <circle key={`dot-${s.key}-${props.index}`} cx={props.cx} cy={props.cy} r={4} fill={s.color} stroke="var(--surface-1)" strokeWidth={2} />
                }
                activeDot={{ r: 6, fill: s.color, stroke: 'var(--surface-1)', strokeWidth: 2 }}
                isAnimationActive
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {km6 && (
        <p className="prose" style={{ marginTop: 12 }}>
          <strong>A estimativa de 6 meses se apoia em poucos pacientes.</strong> Os {fmtPct((km6.persistente_pct))} aos 6 meses no corte
          {corte === 'principal' ? ' principal' : ' de sensibilidade'} são calculados com {fmtInt(km6.em_risco)} pacientes ainda em risco
          naquele mês — contra {fmtInt(dados[corte].resumo.n_coorte)} no início. É o que a faixa mostra: o intervalo de confiança
          abre de {fmtPct(ic3?.[0])} – {fmtPct(ic3?.[1])} aos 3 meses para {fmtPct(ic6?.[0])} – {fmtPct(ic6?.[1])} aos 6.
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
        <strong>Sobre a faixa:</strong>{' '}
        {reconstruido ? (
          <>
            é o IC 95% de{' '}
            <Termo explica="Fórmula padrão para o erro-padrão da curva de Kaplan-Meier, acumulando a contribuição de cada intervalo com eventos.">Greenwood</Termo>{' '}
            com transformação log-log, <strong>reconstruído aqui a partir dos dados agregados</strong> — não veio do ajuste original.
            Os dados publicados trazem persistência e número em risco de cada mês; os eventos do intervalo são recuperados por álgebra
            e alimentam a fórmula. É uma aproximação de tábua de vida, que trata cada mês como um intervalo em vez de usar os tempos
            exatos de evento. O arredondamento das percentagens publicadas desloca os limites em no máximo 0,06 ponto percentual.
          </>
        ) : (
          <>é o IC 95% do ajuste original, como publicado nos dados agregados.</>
        )}{' '}
        Quem não interrompeu é{' '}
        <Termo explica="Sair do acompanhamento sem ter interrompido: o paciente entra no cálculo até o ponto em que foi observado e sai depois dele.">censurado</Termo>{' '}
        3 meses antes do fim dos dados, último ponto em que uma interrupção ainda podia ser vista.
        A queda maior no corte até 10/2025 é compatível com meses finais incompletos, que criam interrupções falsas — por isso o corte principal termina em 08/2025.
        {zoom === 'zoom' && ' Eixo vertical ampliado (começa em 80%).'}
      </p>
    </Card>
  )
}
