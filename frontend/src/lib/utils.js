export function fmt(val, decimals = 2) {
  if (val == null || isNaN(val)) return '—'
  return Number(val).toFixed(decimals)
}

export function fmtLarge(val) {
  if (val == null) return '—'
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`
  if (val >= 1e9)  return `$${(val / 1e9).toFixed(2)}B`
  if (val >= 1e6)  return `$${(val / 1e6).toFixed(2)}M`
  return `$${val}`
}

export function scoreColor(score) {
  if (score >= 75) return 'text-emerald-400'
  if (score >= 50) return 'text-yellow-400'
  if (score >= 25) return 'text-orange-400'
  return 'text-red-400'
}

export function scoreGlow(score) {
  if (score >= 75) return 'drop-shadow(0 0 6px rgba(52,211,153,0.7))'
  if (score >= 50) return 'drop-shadow(0 0 6px rgba(250,204,21,0.7))'
  return 'drop-shadow(0 0 4px rgba(248,113,113,0.5))'
}

export function scoreBg(score) {
  if (score >= 75) return 'from-emerald-500/20 to-emerald-400/5'
  if (score >= 50) return 'from-yellow-500/20 to-yellow-400/5'
  if (score >= 25) return 'from-orange-500/20 to-orange-400/5'
  return 'from-red-500/20 to-red-400/5'
}

export function rsiColor(rsi) {
  if (rsi == null) return 'text-zinc-400'
  if (rsi <= 30) return 'text-emerald-400'
  if (rsi >= 70) return 'text-red-400'
  return 'text-zinc-200'
}

export function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}

export function exchangeFlag(exchange) {
  if (exchange === 'WSE') return '🇵🇱'
  return '🇺🇸'
}
