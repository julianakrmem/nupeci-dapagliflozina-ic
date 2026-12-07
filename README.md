# Dapagliflozina na IC no SUS — dashboard NUPECI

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

1. Crie um repositório no GitHub e envie este projeto para a branch `main`.
2. Em **Settings → Pages**, em *Source*, escolha **GitHub Actions**.
3. A cada push na `main`, o workflow `.github/workflows/deploy.yml` gera o build e publica.

O `base: './'` no `vite.config.ts` faz o site funcionar em `https://<usuario>.github.io/<repo>/`
sem configuração extra.

## Estrutura

- `src/components/` — um componente por bloco do dashboard
- `src/labels.ts` — nomes de UFs, regiões, covariáveis e a grade do mapa

## Atribuição dos dados

Dados: Nexus Cardiometabólico — Study a thon Dasa Brasil 2026, Precision Data, versão 2026.11,
sob Termos de Uso de Dados v1.0

A análise é feita localmente; o repositório guarda apenas resultados agregados, com células
menores que 10 suprimidas. Nenhum dado individual é publicado aqui.
