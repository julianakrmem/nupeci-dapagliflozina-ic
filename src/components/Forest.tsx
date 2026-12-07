import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Dados, Cox, CorteKey } from '../types'
import { fmtNum, fmtP } from '../format'
import { COVARIAVEIS, ORDEM_GRUPOS } from '../labels'
import { Card, Seg, TT, Termo } from './ui'

const TICKS = [0.1, 0.25, 0.5, 1, 2, 4, 10, 25]

export function Forest({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const [modelo, setModelo] = useState<'cox_principal' | 'cox_todas'>('cox_principal')
  const [mostrar, setMostrar] = useState<'ambos' | 'atual'>('ambos')
  const [ordem, setOrdem] = useState<'grupo' | 'hr'>('grupo')
  const [hover, setHover] = useState<{ cov: string; x: number; y: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(760)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setLargura(Math.max(560, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const cortes: CorteKey[] = mostrar === 'ambos' ? ['principal', 'sensibilidade'] : [corte]
  const get = useCallback((k: CorteKey, cov: string) => dados[k][modelo].find((c) => c.covariate === cov), [dados, modelo])

  type Linha = { tipo: 'grupo'; nome: string } | { tipo: 'cov'; cov: string }
  const linhas: Linha[] = useMemo(() => {
    const covs = dados[corte][modelo].map((c) => c.covariate)
    if (ordem === 'hr') {
      return [...covs]
        .sort((a, b) => (get(corte, b)?.HR ?? 0) - (get(corte, a)?.HR ?? 0))
        .map((cov) => ({ tipo: 'cov' as const, cov }))
    }
    return ORDEM_GRUPOS.flatMap((g) => {
      const doGrupo = covs.filter((c) => COVARIAVEIS[c]?.grupo === g)
      if (!doGrupo.length) return []
      return [{ tipo: 'grupo' as const, nome: g }, ...doGrupo.map((cov) => ({ tipo: 'cov' as const, cov }))]
    })
  }, [dados, modelo, ordem, corte, get])

  const W = largura, LBL = Math.min(300, Math.round(W * 0.3)), R = 160, ROW = 30
  const plotW = W - LBL - R
  const H = linhas.length * ROW + 40
  const lo = Math.log(TICKS[0]), hi = Math.log(TICKS[TICKS.length - 1])
  const x = (v: number) => LBL + ((Math.log(Math.min(Math.max(v, TICKS[0]), TICKS[TICKS.length - 1])) - lo) / (hi - lo)) * plotW
  const cor = (k: CorteKey) => (k === 'principal' ? 'var(--series-1)' : 'var(--series-2)')

  let y = 8
  const hovered = hover ? cortes.map((k) => ({ k, c: get(k, hover.cov) })) : []

  return (
    <Card
      title="Idade avançada e internação prévia estão associadas à maior interrupção"
      sub={
        <>
          <Termo explica="Hazard ratio: quantas vezes maior é o risco instantâneo do evento em relação à categoria de referência, ajustado pelas demais covariáveis do modelo.">Hazard ratio</Termo>{' '}
          de interromper (Cox,{' '}
          <Termo explica="Intervalo de confiança de 95%: faixa de valores compatíveis com os dados. Quando cruza o 1, a diferença não é distinguível do acaso.">IC 95%</Termo>
          , escala logarítmica). À direita de 1 = interrompe mais que a referência. Referência: 18–59 anos, sexo masculino, Sudeste,
          sem internação prévia, sem sacubitril/valsartana, sem doença isquêmica registrada.
        </>
      }
      controls={
        <>
          <Seg value={modelo} onChange={setModelo} label="Modelo" options={[{ value: 'cox_principal', label: 'Modelo principal (6 variáveis)' }, { value: 'cox_todas', label: 'Todas as covariáveis' }]} />
          <Seg value={mostrar} onChange={setMostrar} label="Cortes" options={[{ value: 'ambos', label: 'Os dois cortes' }, { value: 'atual', label: 'Só o selecionado' }]} />
          <Seg value={ordem} onChange={setOrdem} label="Ordem" options={[{ value: 'grupo', label: 'Por grupo' }, { value: 'hr', label: 'Por HR' }]} />
        </>
      }
    >
      <div className="legend" style={{ marginBottom: 6 }}>
        {cortes.map((k) => (
          <span key={k}>
            <span className={`sw dot ${k === 'sensibilidade' ? 'ring' : ''}`} style={{ background: cor(k), borderColor: cor(k) }} />
            {k === 'principal' ? `Principal (até ${dados.principal.fim_dos_dados.split('-').reverse().join('/')})` : `Sensibilidade (até ${dados.sensibilidade.fim_dos_dados.split('-').reverse().join('/')})`}
          </span>
        ))}
        <span><span className="sw" style={{ background: 'var(--series-1-soft)' }} />Linha destacada: IC 95% não cruza 1</span>
      </div>
      <div className="forest-wrap" ref={ref} onMouseLeave={() => setHover(null)}>
        <div className="forest-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: 'block' }} role="img" aria-label="Forest plot dos hazard ratios">
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={0} y2={H - 30} stroke={t === 1 ? 'var(--axis)' : 'var(--grid)'} strokeWidth={t === 1 ? 1.5 : 1} />
              <text x={x(t)} y={H - 12} textAnchor="middle" fontSize={11.5} fill="var(--text-secondary)">{String(t).replace('.', ',')}</text>
            </g>
          ))}
          <text x={W - R + 12} y={H - 12} fontSize={11.5} fill="var(--text-secondary)">HR (IC 95%)</text>
          {linhas.map((l) => {
            const yy = y
            y += ROW
            if (l.tipo === 'grupo') {
              return <text key={l.nome} x={4} y={yy + 20} fontSize={11.5} fontWeight={700} fill="var(--text-secondary)" style={{ textTransform: 'uppercase', letterSpacing: '.05em' }}>{l.nome}</text>
            }
            const atual = get(corte, l.cov)
            const sig = atual && (atual.IC95_inf > 1 || atual.IC95_sup < 1)
            const meta = COVARIAVEIS[l.cov]
            return (
              <g
                key={l.cov}
                className={`forest-row ${hover?.cov === l.cov ? 'on' : ''}`}
                onMouseMove={(e) => {
                  const b = ref.current?.getBoundingClientRect()
                  if (b) setHover({ cov: l.cov, x: e.clientX - b.left, y: e.clientY - b.top })
                }}
              >
                <rect className="hl" x={0} y={yy} width={W} height={ROW} rx={6} fill={sig ? 'var(--series-1-soft)' : 'transparent'} />
                <text x={ordem === 'grupo' ? 14 : 4} y={yy + 19} fontSize={13} fill="var(--text-primary)" fontWeight={sig ? 600 : 400}>
                  {meta?.nome ?? l.cov}{ordem === 'hr' && meta ? <tspan fill="var(--text-secondary)" fontSize={11}> · {meta.grupo}</tspan> : null}
                </text>
                {cortes.map((k, i) => {
                  const c = get(k, l.cov)
                  if (!c) return null
                  const off = cortes.length === 2 ? (i === 0 ? -5 : 5) : 0
                  const cy = yy + ROW / 2 + off
                  return (
                    <g key={k}>
                      <line x1={x(c.IC95_inf)} x2={x(c.IC95_sup)} y1={cy} y2={cy} stroke={cor(k)} strokeWidth={2} strokeLinecap="round" />
                      {c.IC95_sup > TICKS[TICKS.length - 1] && <path d={`M${x(c.IC95_sup)} ${cy} l-6 -4 v8z`} fill={cor(k)} />}
                      <circle cx={x(c.HR)} cy={cy} r={k === 'principal' ? 5 : 4.5} fill={k === 'principal' ? cor(k) : 'var(--surface-1)'} stroke={k === 'principal' ? 'var(--surface-1)' : cor(k)} strokeWidth={2} />
                    </g>
                  )
                })}
                {atual && (
                  <text x={W - R + 12} y={yy + 19} fontSize={12.5} fill="var(--text-primary)" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {fmtNum(atual.HR, 2)} ({fmtNum(atual.IC95_inf, 2)}–{fmtNum(atual.IC95_sup, 2)})
                  </text>
                )}
                <rect x={0} y={yy} width={W} height={ROW} fill="transparent" />
              </g>
            )
          })}
        </svg>
        </div>
        {hover && (
          <div className="float-tt" style={{ left: Math.min(hover.x + 14, (ref.current?.clientWidth ?? 600) - 260), top: hover.y + 14 }}>
            <TT
              title={`${COVARIAVEIS[hover.cov]?.nome ?? hover.cov} vs ${COVARIAVEIS[hover.cov]?.ref ?? 'referência'}`}
              rows={hovered.flatMap(({ k, c }) => (c ? linhaTT(k, c, cor(k)) : []))}
            />
          </div>
        )}
      </div>
      <p className="note">
        Uso de sacubitril/valsartana provavelmente marca vínculo com o cuidado especializado, e não um efeito do remédio.
        A região Norte tem poucos pacientes: ver o alerta nos Resultados. Linhas destacadas referem-se ao corte selecionado.
      </p>
    </Card>
  )
}

function linhaTT(k: CorteKey, c: Cox, cor: string) {
  return [
    { k: k === 'principal' ? 'Principal' : 'Sensibilidade', v: `HR ${fmtNum(c.HR, 2)}`, sw: cor, swClass: k === 'sensibilidade' ? 'dot ring' : 'dot' },
    { k: 'IC 95%', v: `${fmtNum(c.IC95_inf, 2)} – ${fmtNum(c.IC95_sup, 2)}` },
    { k: 'p', v: fmtP(c.p) },
  ]
}
