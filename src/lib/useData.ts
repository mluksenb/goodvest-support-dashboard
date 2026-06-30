import { useEffect, useState } from 'react'
import type { DashboardData } from '../types'

export type DataStatus = 'loading' | 'ready' | 'error'

export interface DataController {
  status: DataStatus
  data: DashboardData | null
  error: string | null
}

/**
 * Charge le jeu de données du dashboard depuis `sample-data.json` (données
 * d'exemple, aucune donnée client). Pour brancher des données réelles côté
 * Goodoffice, remplacer ce chargement par un appel à l'API interne renvoyant
 * un objet au format `DashboardData`.
 */
export function useDashboardData(): DataController {
  const [status, setStatus] = useState<DataStatus>('loading')
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const url = `${import.meta.env.BASE_URL}sample-data.json`
        const res = await fetch(url)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = (await res.json()) as DashboardData
        if (cancelled) return
        setData(json)
        setStatus('ready')
      } catch (err: unknown) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Erreur de chargement')
        setStatus('error')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return { status, data, error }
}
