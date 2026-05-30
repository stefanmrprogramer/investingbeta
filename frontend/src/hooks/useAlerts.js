import { useState, useEffect } from 'react'
import { api } from '../lib/api'

export function useAlerts() {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.alerts(50)
      .then(data => setAlerts(data.alerts || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return { alerts, loading }
}
