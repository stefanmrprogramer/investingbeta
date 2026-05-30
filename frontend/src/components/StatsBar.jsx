import { TrendingUp, AlertTriangle, Globe, BarChart2 } from 'lucide-react'

export function StatsBar({ stocks }) {
  const alerts = stocks.filter(s => s.alert_triggered).length
  const avgScore = stocks.length ? Math.round(stocks.reduce((a, b) => a + (b.score || 0), 0) / stocks.length) : 0
  const wse = stocks.filter(s => s.exchange === 'WSE').length
  const us = stocks.filter(s => s.exchange !== 'WSE').length

  const stats = [
    { icon: BarChart2, label: 'Stocks Tracked', value: stocks.length, color: 'text-blue-400' },
    { icon: TrendingUp, label: 'Avg Score', value: `${avgScore}/100`, color: 'text-emerald-400' },
    { icon: AlertTriangle, label: 'Alerts Triggered', value: alerts, color: 'text-yellow-400' },
    { icon: Globe, label: 'US / WSE', value: `${us} / ${wse}`, color: 'text-purple-400' },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map(({ icon: Icon, label, value, color }) => (
        <div key={label} className="card px-4 py-3 flex items-center gap-3">
          <Icon className={`w-5 h-5 shrink-0 ${color}`} />
          <div>
            <p className="text-xs text-zinc-500">{label}</p>
            <p className={`text-lg font-bold ${color}`}>{value}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
