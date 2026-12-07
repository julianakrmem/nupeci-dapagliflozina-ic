import { useState } from 'react'
import type { Dados, CorteKey } from '../types'
import { fmtInt, fmtNum, fmtPct, fmtMesLongo } from '../format'
import { DATA_URL } from '../data'
import { CORTE_NOME, REGIOES } from '../labels'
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

export function Populacao({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const c = dados[corte]
  const r = c.resumo
  const fx = c.faixa_etaria_pct
  const prev = r.prevalencia_covariaveis_pct
  const pct = (v: number | string | undefined) => (typeof v === 'number' ? fmtPct(v) : (v ?? '—'))
  const regioes = c.por_regiao
    .filter((x) => x.n != null)
    .sort((a, b) => (b.n ?? 0) - (a.n ?? 0))
  const suprimidas = c.por_regiao.filter((x) => x.n == null).length

  return (
    <Card
      title="População final analisada"
      sub={`Quem são os ${fmtInt(r.n_coorte)} pacientes que entraram na análise, depois de todas as exclusões do fluxograma. Corte ${CORTE_NOME[corte].toLowerCase()} (até ${fmtMesLongo(c.fim_dos_dados)}).`}
    >
      <div className="stats-row">
        <div className="stat"><div className="label">Pacientes analisados</div><div className="value">{fmtInt(r.n_coorte)}</div></div>
        <div className="stat"><div className="label">Idade mediana</div><div className="value">{fmtNum(r.idade_mediana, 0)} anos</div></div>
        <div className="stat"><div className="label">Mulheres</div><div className="value">{fmtPct(r.pct_fem)}</div></div>
        <div className="stat"><div className="label">Seguimento mediano</div><div className="value">{fmtNum(r.seguimento_mediano_meses, 0)} meses</div></div>
        <div className="stat"><div className="label">Interrupções observadas</div><div className="value">{fmtInt(r.n_interromperam)}</div></div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <div>
          <h4 className="sub-h">Faixa etária na entrada</h4>
          <table className="mini">
            <tbody>
              <tr><td>18 a 59 anos</td><td className="num">{fmtPct(fx['18-59'])}</td></tr>
              <tr><td>60 a 74 anos</td><td className="num">{fmtPct(fx['60-74'])}</td></tr>
              <tr><td>75 anos ou mais</td><td className="num">{fmtPct(fx['75+'])}</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <h4 className="sub-h">Registrado na entrada</h4>
          <table className="mini">
            <tbody>
              <tr><td>Sacubitril/valsartana</td><td className="num">{pct(prev.sacubitril)}</td></tr>
              <tr><td>Doença isquêmica</td><td className="num">{pct(prev.isquemica)}</td></tr>
              <tr><td>Internação por IC no ano anterior</td><td className="num">{pct(prev.int_ic_prev)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <h4 className="sub-h" style={{ marginTop: 18 }}>Distribuição por região</h4>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Região</th><th className="num">Pacientes</th><th className="num">Interromperam</th><th className="num">% interrupção</th><th className="num">Seguimento mediano</th></tr>
          </thead>
          <tbody>
            {regioes.map((x) => (
              <tr key={x.regiao}>
                <td>{REGIOES[x.regiao]}</td>
                <td className="num">{fmtInt(x.n)}</td>
                <td className="num">{fmtInt(x.interromperam)}</td>
                <td className="num">{fmtPct(x.pct_interrup)}</td>
                <td className="num">{fmtNum(x.seguimento_mediano, 0)} meses</td>
              </tr>
            ))}
            {suprimidas > 0 && (
              <tr><td className="sup" colSpan={5}>{suprimidas === 1 ? 'Uma região fica suprimida' : `${suprimidas} regiões ficam suprimidas`} (célula menor que 10). Os pacientes continuam na análise; só não podem ser mostrados aqui. A quebra por UF está na aba Resultados.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="prose" style={{ marginTop: 14 }}>
        A coorte é mais jovem do que a IC brasileira típica (mediana de {fmtNum(r.idade_mediana, 0)} anos, com {fmtPct(fx['75+'])} acima de 75):
        o Componente Especializado exige laudo e acompanhamento, e o PCDT restringe o sacubitril/valsartana a menores de 75 anos,
        o que seleciona quem chega a essa porta. Por isso os achados valem para a população em cuidado especializado,
        e não para toda a IC no SUS. As comorbidades registradas estão muito abaixo do esperado na IC porque a base enxerga
        só o que passa pelo SIA/SIH — não a atenção básica.
      </p>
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
