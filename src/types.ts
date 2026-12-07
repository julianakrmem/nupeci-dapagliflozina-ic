export type CorteKey = 'principal' | 'sensibilidade'

export interface Cox {
  covariate: string
  HR: number
  IC95_inf: number
  IC95_sup: number
  p: number
}

export interface GrupoRow {
  regiao: string
  uf_residencia?: string
  n: number | null
  interromperam: number | null
  seguimento_mediano: number | null
  persistiram: number | null
  pct_interrup: number | null
}

export interface Resumo {
  n_coorte: number
  n_interromperam: number
  idade_mediana: number
  pct_fem: number
  seguimento_mediano_meses: number
  seguimento_maximo_meses: number
  persist_3m: number
  persist_6m: number
  persist_9m: number | null
  pred_auc_teste: number | null
  pred_brier_teste: number | null
  pred_n_teste: number | null
  pred_eventos_teste: number | null
  prevalencia_covariaveis_pct: Record<string, number | string>
  internacoes_ic_em_uso: number
  pessoas_meses_em_uso: number
  pessoas_meses_sem_uso: number
  taxa_int_ic_100pa_em_uso: number
}

export interface Corte {
  fim_dos_dados: string
  resumo: Resumo
  faixa_etaria_pct: Record<string, number>
  persistencia_km: {
    mes: number
    persistente_pct: number
    em_risco?: number
    /** Opcionais: se o reexport trouxer os limites do ajuste original, o painel usa esses em vez de reconstruir. */
    eventos?: number
    ic_inf?: number
    ic_sup?: number
  }[]
  cox_principal: Cox[]
  cox_todas: Cox[]
  por_regiao: GrupoRow[]
  por_uf: GrupoRow[]
}

export interface Etapa {
  etapa: string
  n: number
}

export interface Medicamento {
  proc_id: number
  medicamento: string
  pacientes: number
  ate_entrada: number | null
  depois_entrada: number | null
  pct_coorte: number
}

export interface Dados {
  aviso: string
  principal: Corte
  sensibilidade: Corte
  fluxograma: Etapa[]
  fluxograma_principal: Etapa[]
  inicios_ic_por_mes: { mes: string; n: number }[]
  inicios_ic_uf_ano: { uf_residencia: string; ano: number; n: number | null }[]
  dapa_pacientes_ano_indicacao: { ano: number; ind: string; n: number | null }[]
  medicamentos_ceaf_coorte: Medicamento[]
}
