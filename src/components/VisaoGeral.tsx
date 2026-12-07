import type { Dados, CorteKey } from '../types'
import { addMeses, fmtInt, fmtNum, fmtPct, fmtMesLongo } from '../format'
import { Card, Termo } from './ui'
import { Kpis } from './Kpis'

const hr = (dados: Dados, corte: CorteKey, cov: string) =>
  dados[corte].cox_principal.find((c) => c.covariate === cov)

/** Primeira aba: a pergunta, o desenho do estudo e o que os números dizem. */
export function VisaoGeral({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const c = dados[corte]
  const r = c.resumo
  const km6 = c.persistencia_km.find((p) => p.mes === 6)
  const ultimoAno = Math.max(...dados.dapa_pacientes_ano_indicacao.map((d) => d.ano))
  const porInd = (ind: string) => dados.dapa_pacientes_ano_indicacao.find((d) => d.ano === ultimoAno && d.ind === ind)?.n ?? null
  const entradaAte = addMeses(c.fim_dos_dados, -4)

  const picot: { letra: string; rotulo: string; texto: React.ReactNode }[] = [
    {
      letra: 'P', rotulo: 'População',
      texto: <>Adultos de 18 anos ou mais com insuficiência cardíaca (CID I50 na primeira APAC) que iniciaram dapagliflozina pelo Componente
        Especializado da Assistência Farmacêutica no SUS. {fmtInt(r.n_coorte)} pacientes no corte {corte === 'principal' ? 'principal' : 'de sensibilidade'}.</>,
    },
    {
      letra: 'I', rotulo: 'Exposição',
      texto: <>Dapagliflozina dispensada pelo Componente Especializado (SIGTAP 0604820011), em <Termo explica="Quem retirou pela primeira vez a partir de 01/2023 e não tinha nenhuma retirada em 2022.">novos usuários</Termo>.</>,
    },
    {
      letra: 'C', rotulo: 'Comparação',
      texto: <>Não há grupo comparador externo: é uma coorte única. As comparações são internas — idade, sexo, região, uso de sacubitril/valsartana,
        internação por IC no ano anterior e doença isquêmica registrada.</>,
    },
    {
      letra: 'O', rotulo: 'Desfecho',
      texto: <>Interrupção da dispensação, definida como três meses seguidos sem retirada. A persistência é estimada por{' '}
        <Termo explica="Método que estima a proporção que permanece sem o evento ao longo do tempo, aproveitando também quem foi acompanhado por pouco tempo (censura).">Kaplan-Meier</Termo>.</>,
    },
    {
      letra: 'T', rotulo: 'Tempo',
      texto: <>Entradas de 01/2023 até {fmtMesLongo(entradaAte)}; seguimento até {fmtMesLongo(c.fim_dos_dados)}. Mediana de{' '}
        {fmtNum(r.seguimento_mediano_meses, 0)} meses, máximo de {fmtNum(r.seguimento_maximo_meses, 0)}.</>,
    },
  ]

  const idoso = hr(dados, corte, 'idade75')
  const internado = hr(dados, corte, 'int_ic_prev')
  const norte = hr(dados, corte, 'reg_N')

  return (
    <>
      <Card
        title="A pergunta"
        sub="Prescrever é só o começo: o que acontece depois que o paciente começa a retirar o remédio."
      >
        <p className="prose" style={{ fontSize: 16 }}>
          Entre os adultos que iniciam dapagliflozina para insuficiência cardíaca pelo Componente Especializado do SUS,
          <strong> que proporção continua retirando o medicamento ao longo do tempo, e quem interrompe mais?</strong>
        </p>
        <table className="picot" style={{ marginTop: 18 }}>
          <tbody>
            {picot.map((l) => (
              <tr key={l.letra}>
                <td className="letra">{l.letra} · {l.rotulo}</td>
                <td>{l.texto}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Kpis dados={dados} corte={corte} />

      <Card
        title="Síntese dos achados"
        sub={`Corte ${corte === 'principal' ? 'principal' : 'de sensibilidade'} (até ${fmtMesLongo(c.fim_dos_dados)}). Cada número tem a sua seção própria nas abas seguintes.`}
      >
        <ul className="highlights">
          <li>
            <strong>A continuidade no curto prazo é alta.</strong> {fmtPct(r.persist_3m * 100)} seguem retirando aos 3 meses e{' '}
            {fmtPct(r.persist_6m * 100)} aos 6 meses, com {fmtInt(r.n_interromperam)} interrupções observadas em {fmtInt(r.n_coorte)} pacientes.
          </li>
          <li>
            <strong>Mas a estimativa de 6 meses é frágil.</strong> Ela se apoia em apenas {fmtInt(km6?.em_risco)} pacientes ainda{' '}
            <Termo explica="Pacientes ainda sendo acompanhados naquele mês, sem ter interrompido e sem terem sido censurados.">em risco</Termo>{' '}
            naquele momento — a coorte é recente e a maior parte ainda não completou meio ano de seguimento.
          </li>
          <li>
            <strong>Idade avançada e internação prévia marcam quem interrompe.</strong> 75 anos ou mais:{' '}
            <Termo explica="Hazard ratio: quantas vezes maior é o risco instantâneo de interromper, em relação ao perfil de referência, ajustado pelas demais covariáveis.">HR</Termo>{' '}
            {fmtNum(idoso?.HR, 2)} (IC 95% {fmtNum(idoso?.IC95_inf, 2)}–{fmtNum(idoso?.IC95_sup, 2)}); internação por IC no ano anterior:{' '}
            HR {fmtNum(internado?.HR, 2)} ({fmtNum(internado?.IC95_inf, 2)}–{fmtNum(internado?.IC95_sup, 2)}).
          </li>
          <li>
            <strong>A maior diferença é regional, e provavelmente não é do paciente.</strong> No Norte o HR é{' '}
            {fmtNum(norte?.HR, 2)} ({fmtNum(norte?.IC95_inf, 2)}–{fmtNum(norte?.IC95_sup, 2)}) em relação ao Sudeste.
            São poucos pacientes e as UFs ficam suprimidas: o padrão sugere problema local de serviço ou abastecimento.
          </li>
          <li>
            <strong>No SUS, dapagliflozina ainda é sobretudo um medicamento para diabetes.</strong> Em {ultimoAno},{' '}
            {fmtInt(porInd('E11'))} pessoas a receberam por diabetes contra {fmtInt(porInd('I50'))} por insuficiência cardíaca —
            indicação que só passou a ser dispensada de fato a partir de 11/2024.
          </li>
        </ul>
      </Card>
    </>
  )
}

/** Última aba: o que levar da análise e o que ela não permite afirmar. */
export function Conclusoes({ dados, corte }: { dados: Dados; corte: CorteKey }) {
  const c = dados[corte]
  const r = c.resumo
  const km6 = c.persistencia_km.find((p) => p.mes === 6)
  const idoso = hr(dados, corte, 'idade75')
  const internado = hr(dados, corte, 'int_ic_prev')
  const sacu = hr(dados, corte, 'sacubitril')

  return (
    <>
      <Card title="Principais achados" sub={`Corte ${corte === 'principal' ? 'principal' : 'de sensibilidade'} (até ${fmtMesLongo(c.fim_dos_dados)}).`}>
        <ul className="highlights">
          <li>
            Entre {fmtInt(r.n_coorte)} novos usuários de dapagliflozina por IC no Componente Especializado,{' '}
            {fmtPct(r.persist_6m * 100)} seguiam retirando o medicamento aos 6 meses ({fmtInt(km6?.em_risco)} em risco nesse ponto).
          </li>
          <li>
            A interrupção se concentra em quem tem 75 anos ou mais (HR {fmtNum(idoso?.HR, 2)}) e em quem foi internado por IC
            no ano anterior (HR {fmtNum(internado?.HR, 2)}) — ou seja, nos pacientes de maior risco clínico.
          </li>
          <li>
            Quem também retira sacubitril/valsartana interrompe menos (HR {fmtNum(sacu?.HR, 2)}). Isso provavelmente marca
            vínculo com o cuidado especializado, e não um efeito do medicamento.
          </li>
          <li>
            A diferença regional supera qualquer característica do paciente e aponta para o serviço, não para a adesão individual.
          </li>
        </ul>
      </Card>

      <Card title="O que isso sugere na prática" sub="Leituras possíveis para gestão e para o cuidado. Não são recomendações clínicas.">
        <ul className="highlights">
          <li>
            <strong>Para a assistência farmacêutica:</strong> priorizar o contato de acompanhamento de quem tem 75 anos ou mais e
            de quem teve internação recente por IC — são os perfis em que a retirada falha mais.
          </li>
          <li>
            <strong>Para a gestão estadual:</strong> o sinal do Norte pede checagem local de abastecimento e de fluxo da APAC
            antes de qualquer interpretação sobre comportamento do paciente.
          </li>
          <li>
            <strong>Para o monitoramento:</strong> a janela observável ainda é curta. Repetir a análise com mais competências
            é o que permitirá dizer se a persistência se mantém depois dos 6 meses.
          </li>
        </ul>
      </Card>

      <Card title="O que esta análise não permite afirmar" sub="Os limites vêm da base, não do desenho.">
        <ul className="highlights">
          <li>
            <strong>Que o paciente tomou o remédio.</strong> A base registra dispensação, não uso. E só a do Componente
            Especializado: retirada pela Farmácia Popular ou compra no varejo não aparece, então parte das interrupções
            pode ser troca de canal.
          </li>
          <li>
            <strong>Nada sobre doença renal crônica.</strong> A base registra DRC em{' '}
            {typeof r.prevalencia_covariaveis_pct.drc === 'number' ? fmtPct(r.prevalencia_covariaveis_pct.drc as number) : '—'}{' '}
            da coorte, contra 30% a 60% descritos na literatura para IC. O intervalo de confiança não exclui nada relevante.
          </li>
          <li>
            <strong>Efeito da interrupção sobre internação.</strong> O tempo sem o medicamento somou poucos pessoas-mês e
            menos de 10 internações: não há eventos suficientes para estimar.
          </li>
          <li>
            <strong>Gravidade da IC.</strong> A base não tem fração de ejeção, e a terapia de base dispensada na atenção
            primária não é observável.
          </li>
        </ul>
      </Card>
    </>
  )
}
