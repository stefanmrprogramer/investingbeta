import { Bell, Clock } from 'lucide-react'
import { ScoreBar } from './ScoreBar'
import { fmt, fmtDate, exchangeFlag } from '../lib/utils'

export function AlertLog({ alerts, loading }) {
  return (
    <div className="card flex flex-col h-full">
      <div className="px-4 py-3 border-b border-zinc-800 flex items-center gap-2">
        <Bell className="w-4 h-4 text-yellow-400" />
        <h2 className="font-semibold text-zinc-100 text-sm">Alert History</h2>
        <span className="ml-auto text-xs text-zinc-500">{alerts.length} events</span>
      </div>

      <div className="overflow-y-auto flex-1 divide-y divide-zinc-800/60">
        {loading && (
          <div className="p-6 text-center text-zinc-500 text-sm">Loading…</div>
        )}
        {!loading && alerts.length === 0 && (
          <div className="p-6 text-center text-zinc-500 text-sm">
            No alerts yet. Run a scan with high-scoring stocks to generate alerts.
          </div>
        )}
        {alerts.map(a => (
          <div key={a.id} className="px-4 py-3 hover:bg-zinc-800/30 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-xs">{exchangeFlag(a.exchange)}</span>
                  <span className="font-mono font-bold text-zinc-100 text-sm">{a.ticker}</span>
                  <span className="px-1.5 py-0.5 rounded text-xs bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                    {a.alert_type}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-zinc-500">
                  <span>RSI: <span className="text-zinc-300">{fmt(a.rsi, 1)}</span></span>
                  <span>P/E: <span className="text-zinc-300">{a.pe_ratio ? fmt(a.pe_ratio, 1) : '—'}</span></span>
                  <span>Price: <span className="text-zinc-300">{fmt(a.price, 2)}</span></span>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="w-24 mb-1">
                  <ScoreBar score={a.score} />
                </div>
                <div className="flex items-center gap-1 text-zinc-600 text-xs justify-end">
                  <Clock className="w-3 h-3" />
                  {fmtDate(a.triggered_at)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
