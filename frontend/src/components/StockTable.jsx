import { ChevronUp, ChevronDown, ChevronsUpDown, Bell } from 'lucide-react'
import { ScoreBar } from './ScoreBar'
import { fmt, rsiColor, exchangeFlag, fmtLarge } from '../lib/utils'

function SortIcon({ col, sortBy, order }) {
  if (sortBy !== col) return <ChevronsUpDown className="w-3 h-3 text-zinc-600" />
  return order === 'asc'
    ? <ChevronUp className="w-3 h-3 text-emerald-400" />
    : <ChevronDown className="w-3 h-3 text-emerald-400" />
}

const COLS = [
  { key: 'ticker',    label: 'Ticker',   sortable: true  },
  { key: 'exchange',  label: 'Exchange', sortable: true  },
  { key: 'score',     label: 'Score',    sortable: true  },
  { key: 'close',     label: 'Price',    sortable: false },
  { key: 'rsi',       label: 'RSI(14)',  sortable: true  },
  { key: 'macd_diff', label: 'MACD Δ',  sortable: false },
  { key: 'ema50',     label: 'EMA50',    sortable: false },
  { key: 'pe_ratio',  label: 'P/E',      sortable: true  },
  { key: 'market_cap',label: 'Mkt Cap',  sortable: false },
  { key: 'alert',     label: '',         sortable: false },
]

export function StockTable({ stocks, loading, sortBy, order, onSort, onSelect }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400 text-xs uppercase tracking-wider">
              {COLS.map(col => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-left whitespace-nowrap select-none ${col.sortable ? 'cursor-pointer hover:text-zinc-200' : ''}`}
                  onClick={col.sortable ? () => onSort(col.key) : undefined}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {col.sortable && <SortIcon col={col.key} sortBy={sortBy} order={order} />}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={COLS.length} className="px-4 py-12 text-center text-zinc-500">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                    Loading stocks…
                  </div>
                </td>
              </tr>
            )}
            {!loading && stocks.length === 0 && (
              <tr>
                <td colSpan={COLS.length} className="px-4 py-12 text-center text-zinc-500">
                  No data yet — run a scan to begin.
                </td>
              </tr>
            )}
            {stocks.map((s, i) => (
              <tr
                key={s.ticker}
                className="border-b border-zinc-800/60 hover:bg-zinc-800/40 cursor-pointer transition-colors group"
                onClick={() => onSelect(s)}
              >
                <td className="px-4 py-3 font-mono font-bold text-zinc-100 whitespace-nowrap">
                  <span className="mr-1">{exchangeFlag(s.exchange)}</span>
                  {s.ticker}
                </td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded text-xs bg-zinc-800 text-zinc-400">
                    {s.exchange}
                  </span>
                </td>
                <td className="px-4 py-3 w-36">
                  <ScoreBar score={s.score} />
                </td>
                <td className="px-4 py-3 font-mono text-zinc-200">
                  {fmt(s.close, 2)} <span className="text-zinc-500 text-xs">{s.currency}</span>
                </td>
                <td className={`px-4 py-3 font-mono font-medium ${rsiColor(s.rsi)}`}>
                  {fmt(s.rsi, 1)}
                </td>
                <td className={`px-4 py-3 font-mono ${s.macd_diff > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {s.macd_diff != null ? (s.macd_diff > 0 ? '+' : '') + fmt(s.macd_diff, 4) : '—'}
                </td>
                <td className="px-4 py-3 font-mono text-zinc-400">{fmt(s.ema50, 2)}</td>
                <td className="px-4 py-3 font-mono text-zinc-300">{s.pe_ratio ? fmt(s.pe_ratio, 1) : '—'}</td>
                <td className="px-4 py-3 text-zinc-400">{fmtLarge(s.market_cap)}</td>
                <td className="px-4 py-3">
                  {s.alert_triggered && (
                    <Bell className="w-4 h-4 text-yellow-400" style={{ filter: 'drop-shadow(0 0 4px rgba(250,204,21,0.6))' }} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
