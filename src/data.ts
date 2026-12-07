import { useEffect, useState } from 'react'
import type { Dados } from './types'

export const DATA_URL = `${import.meta.env.BASE_URL}data/dashboard_dados.json`

export function useDados() {
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  useEffect(() => {
    fetch(DATA_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then(setDados)
      .catch((e) => setErro(String(e)))
  }, [])
  return { dados, erro }
}
