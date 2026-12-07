import type { Dados, CorteKey } from '../types'
import { fmtInt, fmtNum, fmtPct, fmtMesLongo } from '../format'

export function Kpis({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const c = dados[corte]
  const r = c.resumo
  const outro = dados[corte === 'principal' ? 'sensibilidade' : 'principal'].resumo
  const km3 = c.persistencia_km.find((p) => p.mes === 3)
  const km6 = c.persistencia_km.find((p) => p.mes === 6)
  return (
    <div className="kpis">
      <section className="card kpi kpi-hero">
        <div className="label">Seguem recebendo dapagliflozina em 6 meses</div>
        <div className="value">{fmtPct(r.persist_6m * 100)}</div>
        <div className="meter" aria-hidden><span style={{ width: `${r.persist_6m * 100}%` }} /></div>
        <div className="detail">
          Kaplan-Meier, {fmtInt(km6?.em_risco)} em risco aos 6 meses · no outro corte:{' '}
          <strong>{fmtPct(outro.persist_6m * 100)}</strong>
        </div>
      </section>
      <section className="card kpi">
        <div className="label">Coorte analítica</div>
        <div className="value">{fmtInt(r.n_coorte)}</div>
        <div className="detail">adultos com IC, novos usuários · dados até {fmtMesLongo(c.fim_dos_dados)}</div>
      </section>
      <section className="card kpi">
        <div className="label">Interromperam</div>
        <div className="value">{fmtInt(r.n_interromperam)}</div>
        <div className="detail">{fmtPct((r.n_interromperam / r.n_coorte) * 100)} da coorte · persistência em 3 meses {fmtPct(r.persist_3m * 100)} ({fmtInt(km3?.em_risco)} em risco)</div>
      </section>
      <section className="card kpi">
        <div className="label">Idade mediana</div>
        <div className="value">{fmtNum(r.idade_mediana, 0)} anos</div>
        <div className="detail">{fmtPct(r.pct_fem)} mulheres</div>
      </section>
      <section className="card kpi">
        <div className="label">Seguimento mediano</div>
        <div className="value">{fmtNum(r.seguimento_mediano_meses, 0)} meses</div>
        <div className="detail">máximo de {r.seguimento_maximo_meses} meses</div>
      </section>
    </div>
  )
}
