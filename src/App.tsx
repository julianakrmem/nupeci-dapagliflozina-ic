import { useEffect, useState } from 'react'
import { useDados } from './data'
import type { CorteKey } from './types'
import { fmtInt, fmtMesLongo, fmtNum, fmtPct } from './format'
import { Seg } from './components/ui'
import { Kpis } from './components/Kpis'
import { KMChart } from './components/KMChart'
import { MonthlyStarts } from './components/MonthlyStarts'
import { Geografia } from './components/Geografia'
import { Forest } from './components/Forest'
import { Perfil } from './components/Perfil'
import { PerfilEntrada, Medicamentos, Indicacoes } from './components/PerfilCoorte'
import { Fluxograma, Populacao, Comorbidades, SemEfeito, Definicoes } from './components/Metodo'

const ABAS = [
  { id: 'metodo', nome: 'Método' },
  { id: 'panorama', nome: 'Resultados' },
  { id: 'risco', nome: 'Risco de interromper' },
  { id: 'perfil', nome: 'Perfil e medicamentos' },
] as const
type Aba = (typeof ABAS)[number]['id']

const abaDoHash = (): Aba => {
  const h = window.location.hash.replace('#', '')
  return (ABAS.find((a) => a.id === h)?.id ?? 'metodo') as Aba
}

export default function App() {
  const { dados, erro } = useDados()
  const [aba, setAba] = useState<Aba>(abaDoHash)
  const [corte, setCorte] = useState<CorteKey>('principal')
  const [tema, setTema] = useState<'light' | 'dark'>(() =>
    (localStorage.getItem('tema') as 'light' | 'dark') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))

  useEffect(() => {
    document.documentElement.dataset.theme = tema
    localStorage.setItem('tema', tema)
  }, [tema])
  useEffect(() => {
    const f = () => setAba(abaDoHash())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  const irPara = (a: Aba) => {
    window.history.replaceState(null, '', `#${a}`)
    setAba(a)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (erro) return <div className="wrap" style={{ padding: 40 }}>Não foi possível carregar os dados: {erro}</div>
  if (!dados) return <div className="wrap" style={{ padding: 40, color: 'var(--text-secondary)' }}>Carregando dados…</div>

  const p = dados.principal
  const anoCtx = Math.max(...dados.dapa_pacientes_ano_indicacao.map((d) => d.ano))
  const nPorInd = (ind: string) => dados.dapa_pacientes_ano_indicacao.find((d) => d.ano === anoCtx && d.ind === ind)?.n ?? null
  const hrNorte = p.cox_principal.find((c) => c.covariate === 'reg_N')?.HR ?? null
  return (
    <>
      <header className="hero-head">
        <div className="wrap">
          <div className="eyebrow">NUPECI · Study-a-thon RWE Brasil 2026</div>
          <h1>Prescrever é só o começo: quem continua recebendo dapagliflozina para insuficiência cardíaca no SUS</h1>
          <p className="lede">
            No SUS, a dapagliflozina é sobretudo um medicamento para diabetes: em {anoCtx}, {fmtInt(nPorInd('E11'))} pessoas a receberam por diabetes,
            contra {fmtInt(nPorInd('I50'))} por insuficiência cardíaca — indicação que só passou a ser dispensada de fato a partir de 11/2024.
            Entre os {fmtInt(p.resumo.n_coorte)} adultos que iniciaram por IC (CID I50) pelo Componente Especializado, {fmtPct(p.resumo.persist_6m * 100)} seguem recebendo em 6 meses.
            Interrompem mais os idosos com 75 anos ou mais e quem foi internado por IC no ano anterior — mas a maior diferença é regional:
            no Norte, o risco de interromper é {fmtNum(hrNorte, 1)} vezes o do Sudeste.
            Coorte Nexus Cardiometabólico (SIA/SIH-SUS), seguida até {fmtMesLongo(p.fim_dos_dados)}.
          </p>
        </div>
      </header>

      <nav className="toolbar">
        <div className="wrap">
          <div className="tabs" role="tablist">
            {ABAS.map((a) => (
              <button key={a.id} role="tab" className="tab" aria-selected={aba === a.id} onClick={() => irPara(a.id)}>{a.nome}</button>
            ))}
          </div>
          <span className="spacer" />
          <span className="seg-label">Corte dos dados</span>
          <Seg value={corte} onChange={setCorte} label="Corte dos dados" options={[
            { value: 'principal', label: `Principal · até ${fmtMesLongo(dados.principal.fim_dos_dados)}` },
            { value: 'sensibilidade', label: `Sensibilidade · até ${fmtMesLongo(dados.sensibilidade.fim_dos_dados)}` },
          ]} />
          <button className="icon-btn" onClick={() => setTema(tema === 'dark' ? 'light' : 'dark')} aria-label="Alternar tema claro/escuro" title="Alternar tema">
            {tema === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </nav>

      <main className="wrap">
        {aba === 'panorama' && (
          <>
            <Kpis dados={dados} corte={corte} />
            <Indicacoes dados={dados} />
            <div className="grid cols-2">
              <KMChart dados={dados} corte={corte} />
              <MonthlyStarts dados={dados} corte={corte} />
            </div>
            <Geografia dados={dados} corte={corte} />
          </>
        )}
        {aba === 'risco' && (
          <>
            <Perfil dados={dados} corte={corte} />
            <Forest dados={dados} corte={corte} />
            <Comorbidades dados={dados} corte={corte} />
          </>
        )}
        {aba === 'perfil' && (
          <>
            <PerfilEntrada dados={dados} />
            <Medicamentos dados={dados} />
          </>
        )}
        {aba === 'metodo' && (
          <>
            <Fluxograma dados={dados} corte={corte} />
            <Populacao dados={dados} corte={corte} />
            <Definicoes dados={dados} />
            <SemEfeito dados={dados} corte={corte} />
          </>
        )}
      </main>

      <footer>
        <div className="wrap">
          <p className="atribuicao">
            Dados: Nexus Cardiometabólico — Study a thon Dasa Brasil 2026, Precision Data, versão 2026.11, sob Termos de Uso de Dados v1.0
          </p>
          <p className="rodape-nota">
            {dados.aviso} Análise local da equipe NUPECI. Todos os números deste site vêm de <code>data/dashboard_dados.json</code>.
          </p>
        </div>
      </footer>
    </>
  )
}
