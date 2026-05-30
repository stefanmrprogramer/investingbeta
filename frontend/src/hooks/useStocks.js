import { useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api'

export function useStocks() {
  const [stocks, setStocks] = useState([])
  const [loading, setLoading] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState(null)
  const [scannedAt, setScannedAt] = useState(null)
  const [sortBy, setSortBy] = useState('score')
  const [order, setOrder] = useState('desc')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.stocks({ sort_by: sortBy, order })
      setStocks(data.stocks || [])
      setScannedAt(data.scanned_at)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [sortBy, order])

  const scan = useCallback(async () => {
    setScanning(true)
    setError(null)
    try {
      await api.scan()
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setScanning(false)
    }
  }, [load])

  const toggleSort = (col) => {
    if (sortBy === col) setOrder(o => o === 'desc' ? 'asc' : 'desc')
    else { setSortBy(col); setOrder('desc') }
  }

  useEffect(() => { load() }, [load])

  return { stocks, loading, scanning, error, scannedAt, sortBy, order, toggleSort, scan, reload: load }
}
