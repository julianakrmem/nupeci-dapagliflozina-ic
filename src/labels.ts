export const REGIOES: Record<string, string> = {
  N: 'Norte',
  NE: 'Nordeste',
  CO: 'Centro-Oeste',
  SE: 'Sudeste',
  S: 'Sul',
}

export const UF_REGIAO: Record<string, string> = {
  AC: 'N', AM: 'N', AP: 'N', PA: 'N', RO: 'N', RR: 'N', TO: 'N',
  AL: 'NE', BA: 'NE', CE: 'NE', MA: 'NE', PB: 'NE', PE: 'NE', PI: 'NE', RN: 'NE', SE: 'NE',
  DF: 'CO', GO: 'CO', MS: 'CO', MT: 'CO',
  ES: 'SE', MG: 'SE', RJ: 'SE', SP: 'SE',
  PR: 'S', RS: 'S', SC: 'S',
}

export const UF_NOME: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará',
  DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais',
  MS: 'Mato Grosso do Sul', MT: 'Mato Grosso', PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco',
  PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RO: 'Rondônia',
  RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina', SE: 'Sergipe', SP: 'São Paulo',
  TO: 'Tocantins',
}

/** Posição de cada UF no mapa em grade (coluna, linha) */
export const UF_GRID: Record<string, [number, number]> = {
  RR: [2, 0], AP: [3, 0],
  AM: [1, 1], PA: [2, 1], MA: [3, 1], CE: [4, 1], RN: [5, 1],
  AC: [0, 2], RO: [1, 2], TO: [2, 2], PI: [3, 2], PE: [4, 2], PB: [5, 2],
  MT: [1, 3], GO: [2, 3], BA: [3, 3], SE: [4, 3], AL: [5, 3],
  MS: [1, 4], DF: [2, 4], MG: [3, 4], ES: [4, 4],
  SP: [2, 5], RJ: [3, 5],
  PR: [2, 6],
  SC: [2, 7],
  RS: [2, 8],
}

export const COVARIAVEIS: Record<string, { nome: string; grupo: string; ref?: string }> = {
  idade60_74: { nome: '60 a 74 anos', grupo: 'Idade', ref: '18 a 59 anos' },
  idade75: { nome: '75 anos ou mais', grupo: 'Idade', ref: '18 a 59 anos' },
  fem: { nome: 'Sexo feminino', grupo: 'Sexo', ref: 'masculino' },
  reg_N: { nome: 'Norte', grupo: 'Região', ref: 'Sudeste' },
  reg_NE: { nome: 'Nordeste', grupo: 'Região', ref: 'Sudeste' },
  reg_S: { nome: 'Sul', grupo: 'Região', ref: 'Sudeste' },
  reg_CO: { nome: 'Centro-Oeste', grupo: 'Região', ref: 'Sudeste' },
  sacubitril: { nome: 'Sacubitril/valsartana', grupo: 'Tratamento e história', ref: 'sem' },
  int_ic_prev: { nome: 'Internação por IC no ano anterior', grupo: 'Tratamento e história', ref: 'sem' },
  isquemica: { nome: 'Doença isquêmica registrada', grupo: 'Tratamento e história', ref: 'sem' },
  hipertensao: { nome: 'Hipertensão', grupo: 'Comorbidades pouco captadas', ref: 'sem' },
  dm: { nome: 'Diabetes', grupo: 'Comorbidades pouco captadas', ref: 'sem' },
  drc: { nome: 'Doença renal crônica', grupo: 'Comorbidades pouco captadas', ref: 'sem' },
  fa: { nome: 'Fibrilação atrial', grupo: 'Comorbidades pouco captadas', ref: 'sem' },
}

export const ORDEM_GRUPOS = ['Idade', 'Sexo', 'Região', 'Tratamento e história', 'Comorbidades pouco captadas']

export const PREVALENCIAS: { key: string; nome: string; poucoCaptada?: boolean }[] = [
  { key: 'sacubitril', nome: 'Sacubitril/valsartana' },
  { key: 'isquemica', nome: 'Doença isquêmica registrada' },
  { key: 'int_ic_prev', nome: 'Internação por IC no ano anterior' },
  { key: 'hipertensao', nome: 'Hipertensão', poucoCaptada: true },
  { key: 'fa', nome: 'Fibrilação atrial', poucoCaptada: true },
  { key: 'dm', nome: 'Diabetes', poucoCaptada: true },
  { key: 'drc', nome: 'Doença renal crônica', poucoCaptada: true },
  { key: 'dialise', nome: 'Diálise', poucoCaptada: true },
]

export const INDICACOES: Record<string, string> = {
  E11: 'Diabetes tipo 2 (E11)',
  I50: 'Insuficiência cardíaca (I50)',
  N18: 'Doença renal crônica (N18)',
}

export const CORTE_NOME = { principal: 'Principal', sensibilidade: 'Sensibilidade' } as const
