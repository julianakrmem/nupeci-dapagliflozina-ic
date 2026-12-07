# Dapagliflozina na IC no SUS — dashboard NUPECI

**No ar: https://julianakrmem.github.io/nupeci-dapagliflozina-ic/**

Site estático em React (Vite + TypeScript + Recharts). **A única fonte de dados é
`public/data/dashboard_dados.json`**: o site lê esse arquivo ao abrir; para atualizar os
números, basta substituir o JSON (mesma estrutura) e publicar de novo.

## Rodar localmente

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/
```

## Publicar no GitHub Pages

Já está configurado: em **Settings → Pages**, o *Source* é **GitHub Actions**. A cada push na
`main`, o workflow `.github/workflows/deploy.yml` gera o build e publica em
https://julianakrmem.github.io/nupeci-dapagliflozina-ic/

O `base: './'` no `vite.config.ts` faz o site funcionar em `https://<usuario>.github.io/<repo>/`
sem configuração extra, então um fork publica sozinho depois de escolher GitHub Actions como
*Source*.

## Estrutura

- `src/components/` — um componente por bloco do dashboard
- `src/labels.ts` — nomes de UFs, regiões, covariáveis e a grade do mapa

## Atribuição dos dados

Dados: Nexus Cardiometabólico — Study a thon Dasa Brasil 2026, Precision Data, versão 2026.11,
sob Termos de Uso de Dados v1.0

A análise é feita localmente; o repositório guarda apenas resultados agregados, com células
menores que 10 suprimidas. Nenhum dado individual é publicado aqui.
