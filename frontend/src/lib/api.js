const BASE = '/api'

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, options)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json()
}

export const api = {
  stocks: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return req(`/stocks${qs ? '?' + qs : ''}`)
  },
  scan: () => req('/scan', { method: 'POST' }),
  alerts: (limit = 50) => req(`/alerts?limit=${limit}`),
  chart: (ticker, period = '6mo') => req(`/chart/${ticker}?period=${period}`),
  health: () => req('/health'),
}
