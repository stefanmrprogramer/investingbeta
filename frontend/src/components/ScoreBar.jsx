import { scoreColor } from '../lib/utils'

export function ScoreBar({ score }) {
  const pct = Math.min(100, Math.max(0, score || 0))
  const color = pct >= 75 ? '#34d399' : pct >= 50 ? '#facc15' : pct >= 25 ? '#fb923c' : '#f87171'

  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className={`font-bold tabular-nums text-sm w-8 shrink-0 ${scoreColor(pct)}`}>
        {pct}
      </span>
      <div className="flex-1 bg-zinc-800 rounded-full h-1.5 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color, boxShadow: `0 0 6px ${color}` }}
        />
      </div>
    </div>
  )
}
