import { useState } from 'react'
import type { Dados, CorteKey } from '../types'
import { fmtNum, fmtMesLongo } from '../format'
import { COVARIAVEIS, CORTE_NOME, REGIOES, UF_GRID, UF_NOME, UF_REGIAO } from '../labels'
import { AlertIcon, Card, Seg, Termo } from './ui'

type Estado = { idade: '18-59' | '60-74' | '75+'; sexo: 'M' | 'F'; regiao: 'SE' | 'N' | 'NE' | 'S' | 'CO'; sacubitril: 'nao' | 'sim'; int_ic_prev: 'nao' | 'sim'; isquemica: 'nao' | 'sim' }
const REF: Estado = { idade: '18-59', sexo: 'M', regiao: 'SE', sacubitril: 'nao', int_ic_prev: 'nao', isquemica: 'nao' }

const PRESETS: { nome: string; e: Partial<Estado> }[] = [
  { nome: 'Referência', e: {} },
  { nome: 'Idoso internado sem sacubitril', e: { idade: '75+', int_ic_prev: 'sim' } },
  { nome: 'Adulto em uso de sacubitril', e: { sacubitril: 'sim' } },
]

function covsAtivas(e: Estado): string[] {
  const out: string[] = []
  if (e.idade === '60-74') out.push('idade60_74')
  if (e.idade === '75+') out.push('idade75')
  if (e.sexo === 'F') out.push('fem')
  if (e.regiao !== 'SE') out.push(`reg_${e.regiao}`)
  if (e.sacubitril === 'sim') out.push('sacubitril')
  if (e.int_ic_prev === 'sim') out.push('int_ic_prev')
  if (e.isquemica === 'sim') out.push('isquemica')
  return out
}

export function Perfil({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const [e, setE] = useState<Estado>({ ...REF, idade: '75+', int_ic_prev: 'sim' })
  const set = <K extends keyof Estado>(k: K) => (v: Estado[K]) => setE((s) => ({ ...s, [k]: v }))
  const modelo = dados[corte].cox_principal
  const ativas = covsAtivas(e)
  const fatores = ativas.map((cov) => ({ cov, hr: modelo.find((c) => c.covariate === cov)?.HR ?? 1 }))
  const hr = fatores.reduce((p, f) => p * f.hr, 1)
  const outro = dados[corte === 'principal' ? 'sensibilidade' : 'principal'].cox_principal
  const hrOutro = ativas.reduce((p, cov) => p * (outro.find((c) => c.covariate === cov)?.HR ?? 1), 1)
  const maxLog = Math.log(16)
  const pos = (v: number) => Math.max(-1, Math.min(1, Math.log(v) / maxLog)) * 50

  const nivel = hr >= 2 ? 'Prioridade alta para contato' : hr >= 1.3 ? 'Atenção' : hr <= 0.8 ? 'Risco menor que a referência' : 'Semelhante à referência'

  return (
    <Card
      title="Perfil de atenção para a assistência farmacêutica e a APS"
      sub={`Monte o perfil do paciente. O número compara o risco de interromper com o do perfil de referência, pelo modelo principal do corte ${CORTE_NOME[corte].toLowerCase()} (até ${fmtMesLongo(dados[corte].fim_dos_dados)}).`}
      controls={<div className="presets">{PRESETS.map((p) => <button key={p.nome} className="chip" onClick={() => setE({ ...REF, ...p.e })}>{p.nome}</button>)}</div>}
    >
      <div className="grid cols-3-2" style={{ alignItems: 'start' }}>
        <div className="profile-grid">
          <div className="field"><label>Faixa etária</label><Seg value={e.idade} onChange={set('idade')} options={[{ value: '18-59', label: '18–59' }, { value: '60-74', label: '60–74' }, { value: '75+', label: '75+' }]} /></div>
          <div className="field"><label>Sexo</label><Seg value={e.sexo} onChange={set('sexo')} options={[{ value: 'M', label: 'Masculino' }, { value: 'F', label: 'Feminino' }]} /></div>
          <div className="field"><label>Internação por IC no ano anterior</label><Seg value={e.int_ic_prev} onChange={set('int_ic_prev')} options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]} /></div>
          <div className="field"><label>Recebe sacubitril/valsartana</label><Seg value={e.sacubitril} onChange={set('sacubitril')} options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]} /></div>
          <div className="field"><label>Doença isquêmica registrada</label><Seg value={e.isquemica} onChange={set('isquemica')} options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]} /></div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>Região</label>
            <div className="regiao-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <Seg value={e.regiao} onChange={set('regiao')} options={[{ value: 'SE', label: 'SE' }, { value: 'S', label: 'S' }, { value: 'CO', label: 'CO' }, { value: 'NE', label: 'NE' }, { value: 'N', label: 'N' }]} />
                <div className="regiao-nome">{REGIOES[e.regiao]}{e.regiao === 'SE' ? ' · referência' : ''}</div>
              </div>
              <MiniMapa regiao={e.regiao} onSelect={(r) => set('regiao')(r as Estado['regiao'])} />
            </div>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            <Termo explica="Hazard ratio: quantas vezes maior é o risco instantâneo de interromper em relação ao perfil de referência (18 a 59 anos, masculino, Sudeste, sem internação prévia, sem sacubitril/valsartana, sem doença isquêmica).">HR</Termo>{' '}
            estimado em relação ao perfil de referência
          </div>
          <div className="result-big">× {fmtNum(hr, 1)}</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginTop: 6 }}>{nivel}</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
            No outro corte: × {fmtNum(hrOutro, 1)}
          </div>
          {fatores.length > 0 && (
            <div className="contrib">
              {fatores.map((f) => (
                <FatorRow key={f.cov} nome={COVARIAVEIS[f.cov]?.nome ?? f.cov} hr={f.hr} pos={pos} />
              ))}
            </div>
          )}
          {!fatores.length && <p className="note">Este é o perfil de referência (× 1,0).</p>}
        </div>
      </div>
      {e.regiao === 'N' && (
        <div className="alert" style={{ marginTop: 14 }}>
          <AlertIcon />
          <div><strong>Região Norte: interpretar com cuidado</strong>O HR do Norte reflete poucos pacientes e provavelmente um problema local de serviço ou abastecimento, não uma característica do paciente.</div>
        </div>
      )}
      <p className="note">
        <strong>Ferramenta exploratória, sem validação para uso clínico individual.</strong> O valor acima é o produto dos HRs do modelo de Cox:
        descreve o risco médio de um perfil dentro desta coorte, não prevê o que acontecerá com um paciente. Serve para priorizar o contato de
        acompanhamento. O produto assume efeitos multiplicativos e não tem intervalo de confiança (as covariâncias não estão no JSON), e há poucos
        eventos para estimar e validar um modelo preditivo.
        Barras: à direita do centro aumentam o risco, à esquerda reduzem.
      </p>
    </Card>
  )
}

function FatorRow({ nome, hr, pos }: { nome: string; hr: number; pos: (v: number) => number }) {
  const p = pos(hr)
  return (
    <>
      <span>{nome}</span>
      <span className="track">
        <span className="mid" />
        <span className="bar" style={{
          left: p >= 0 ? '50%' : `${50 + p}%`, width: `${Math.abs(p)}%`,
          background: p >= 0 ? 'var(--series-2)' : 'var(--series-1)',
          borderRadius: p >= 0 ? '0 4px 4px 0' : '4px 0 0 4px',
        }} />
      </span>
      <span className="num">× {fmtNum(hr, 2)}</span>
    </>
  )
}

function MiniMapa({ regiao, onSelect }: { regiao: string; onSelect: (r: string) => void }) {
  const T = 11, G = 2
  return (
    <svg className="mini-mapa" width={6 * (T + G)} height={9 * (T + G)} viewBox={`0 0 ${6 * (T + G)} ${9 * (T + G)}`} role="img" aria-label={`Mapa do Brasil com a região ${REGIOES[regiao]} destacada`}>
      {Object.entries(UF_GRID).map(([uf, [cx, cy]]) => {
        const r = UF_REGIAO[uf]
        const on = r === regiao
        return (
          <rect
            key={uf}
            x={cx * (T + G)}
            y={cy * (T + G)}
            width={T}
            height={T}
            rx={2.5}
            fill={on ? 'var(--series-1)' : 'var(--muted-fill)'}
            opacity={on ? 1 : 0.55}
            style={{ cursor: 'pointer', transition: 'fill .25s, opacity .25s' }}
            onClick={() => onSelect(r)}
          >
            <title>{`${UF_NOME[uf]} (${REGIOES[r]})`}</title>
          </rect>
        )
      })}
    </svg>
  )
}
