import { Activity, RefreshCw } from 'lucide-react'

export function Header({ scanning, onScan, scannedAt }) {
  return (
    <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-screen-2xl mx-auto flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <Activity className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-zinc-100">InvestingBeta</h1>
            <p className="text-xs text-zinc-500 leading-none">Stock Analysis Terminal</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {scannedAt && (
            <span className="hidden sm:block text-xs text-zinc-500">
              Last scan: {new Date(scannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button
            onClick={onScan}
            disabled={scanning}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium hover:bg-emerald-500/20 hover:border-emerald-400/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
            {scanning ? 'Scanning…' : 'Manual Scan'}
          </button>
        </div>
      </div>
    </header>
  )
}
