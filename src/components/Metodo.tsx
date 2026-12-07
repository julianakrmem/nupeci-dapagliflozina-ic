import { useState } from 'react'
import type { Dados, CorteKey } from '../types'
import { fmtInt, fmtNum, fmtPct, fmtMesLongo } from '../format'
import { DATA_URL } from '../data'
import { Card, Seg } from './ui'

export function Fluxograma({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const [c, setC] = useState<CorteKey>(corte)
  const etapas = c === 'principal' ? dados.fluxograma_principal : dados.fluxograma
  const max = etapas[0].n
  const [escala, setEscala] = useState<'lin' | 'log'>('log')
  const w = (n: number) => (escala === 'lin' ? (n / max) * 100 : (Math.log10(n) / Math.log10(max)) * 100)
  return (
    <Card
      title="Fluxograma da coorte"
      sub="Número de pacientes em cada etapa. A última etapa muda com o corte."
      controls={
        <>
          <Seg value={c} onChange={setC} options={[{ value: 'principal', label: `Principal (até ${fmtMesLongo(dados.principal.fim_dos_dados)})` }, { value: 'sensibilidade', label: `Sensibilidade (até ${fmtMesLongo(dados.sensibilidade.fim_dos_dados)})` }]} />
          <Seg value={escala} onChange={setEscala} label="Escala" options={[{ value: 'log', label: 'Log' }, { value: 'lin', label: 'Linear' }]} />
        </>
      }
    >
      <div className="funnel">
        {etapas.map((e, i) => {
          const prev = i ? etapas[i - 1].n : null
          const perda = prev != null ? prev - e.n : 0
          return (
            <div className="funnel-step" key={i} title={prev ? `${fmtInt(perda)} excluídos nesta etapa` : undefined}>
              <span className="n-badge">{i + 1}</span>
              <div>
                <div className="txt">{e.etapa}</div>
                <div className="track"><div className="fill" style={{ width: `${w(e.n)}%`, background: i === etapas.length - 1 ? 'var(--series-2)' : undefined }} /></div>
              </div>
              <div className="val">
                {fmtInt(e.n)}
                <span className="drop">{prev == null ? 'ponto de partida' : perda ? `− ${fmtInt(perda)} (${fmtPct((perda / prev) * 100)})` : 'sem exclusões'}</span>
              </div>
            </div>
          )
        })}
      </div>
      <p className="note">{escala === 'log' ? 'Escala logarítmica para que as etapas pequenas fiquem visíveis.' : 'Escala linear: as etapas finais ficam pequenas perto do total de usuários.'}</p>
    </Card>
  )
}

export function SemEfeito({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const r = dados[corte].resumo
  return (
    <Card title="Por que não estimamos o efeito da interrupção sobre internação" sub={`Corte ${corte} (até ${fmtMesLongo(dados[corte].fim_dos_dados)}).`}>
      <div className="stats-row">
        <div className="stat"><div className="label">Pessoas-mês em uso</div><div className="value">{fmtInt(r.pessoas_meses_em_uso)}</div></div>
        <div className="stat"><div className="label">Internações por IC em uso</div><div className="value">{fmtInt(r.internacoes_ic_em_uso)}</div></div>
        <div className="stat"><div className="label">Taxa em uso (por 100 pessoas-ano)</div><div className="value">{fmtNum(r.taxa_int_ic_100pa_em_uso, 2)}</div></div>
        <div className="stat"><div className="label">Pessoas-mês sem uso</div><div className="value">{fmtInt(r.pessoas_meses_sem_uso)}</div></div>
      </div>
      <p className="prose" style={{ marginTop: 12 }}>
        Como quase todos seguiram recebendo o remédio, o tempo sem dapagliflozina somou só {fmtInt(r.pessoas_meses_sem_uso)} pessoas-mês, com menos de 10 internações por IC,
        contra {fmtInt(r.pessoas_meses_em_uso)} pessoas-mês em uso. Um Cox com exposição tempo-dependente não pode ser estimado com tão poucos eventos: a pergunta fica para quando houver mais seguimento.
      </p>
    </Card>
  )
}

export function Predicao({ dados }: { dados: Dados }) {
  return (
    <Card title="Desempenho preditivo" sub="Modelo avaliado em amostra de teste. AUC de 0,5 equivale ao acaso; por isso o perfil de risco serve para priorizar, não para prever.">
      <div className="table-wrap" style={{ maxHeight: 'none' }}>
        <table>
          <thead><tr><th>Corte</th><th className="num">AUC (teste)</th><th className="num">Brier</th><th className="num">n teste</th><th className="num">Eventos no teste</th></tr></thead>
          <tbody>
            {(['principal', 'sensibilidade'] as const).map((k) => {
              const r = dados[k].resumo
              return (
                <tr key={k}>
                  <td>{k === 'principal' ? 'Principal' : 'Sensibilidade'} (até {fmtMesLongo(dados[k].fim_dos_dados)})</td>
                  <td className="num">{fmtNum(r.pred_auc_teste, 3)}</td>
                  <td className="num">{fmtNum(r.pred_brier_teste, 4)}</td>
                  <td className="num">{fmtInt(r.pred_n_teste)}</td>
                  <td className="num">{fmtInt(r.pred_eventos_teste)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export function Definicoes({ dados }: { dados: Dados }) {
  return (
    <Card title="Definições, decisões e limitações">
      <div className="prose">
        <ul>
          <li><strong>Fonte:</strong> Nexus Cardiometabólico (Precision Data), 519.015 pacientes com eventos no SUS de 2022 a 2025 (Oliveira et al., Pharmacoepidemiol Drug Saf 2026;35(6):e70391). Análise feita localmente; só resultados agregados, com células menores que 10 suprimidas.</li>
          <li><strong>Dapagliflozina:</strong> SIGTAP 0604820011, base SIA-APAC de medicamentos.</li>
          <li><strong>Novo usuário:</strong> 1ª dispensação a partir de 01/2023 sem nenhuma em 2022; CID I50 na 1ª APAC; 18 anos ou mais. A oferta para IC aparece de fato a partir de 11/2024.</li>
          <li><strong>Interrupção:</strong> 3 meses seguidos sem retirada (a APAC vale 3 competências). Quem não interrompeu é censurado 3 meses antes do fim dos dados, já que os registros levam cerca de 3 meses para se completar. O óbito só é conhecido quando ocorre em internação (SIH; a base não tem ligação com o SIM) e censura o seguimento.</li>
          <li><strong>Sensibilidade:</strong> contando só interrupções com algum registro posterior no SUS (sinal de vida), os fatores associados se mantêm.</li>
          <li><strong>Fim dos dados:</strong> {fmtMesLongo(dados.principal.fim_dos_dados)} na análise principal; {fmtMesLongo(dados.sensibilidade.fim_dos_dados)} como sensibilidade. Os registros caem a partir de 09/2025, o que indica meses incompletos.</li>
          <li><strong>Modelo principal:</strong> idade, sexo, região, sacubitril/valsartana, internação por IC no ano anterior e doença isquêmica. Covariáveis cuja prevalência captada era incompatível com a esperada na IC (diabetes, hipertensão, DRC, fibrilação atrial, diálise) foram excluídas do modelo principal e mantidas em análise de sensibilidade; os HRs praticamente não mudam.</li>
          <li><strong>Limitações:</strong> sem fração de ejeção; dispensação não é uso; terapia de base da IC (dispensada na atenção primária e na Farmácia Popular) não observável; seguimento máximo de {dados.principal.resumo.seguimento_maximo_meses} meses; o Nexus representa a população em cuidado especializado; a persistência é a da retirada pelo Componente Especializado — dispensações da Farmácia Popular não aparecem, e parte das interrupções pode ser troca de canal, sobretudo em quem também tem diabetes; óbito fora do hospital não é captado.</li>
        </ul>
        <p style={{ marginTop: 14 }}>
          <a className="btn" href={DATA_URL} download="dashboard_dados.json">⬇ Baixar os dados agregados (JSON)</a>
        </p>
      </div>
    </Card>
  )
}
