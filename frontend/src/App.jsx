import { useState } from 'react'
import { Header } from './components/Header'
import { StatsBar } from './components/StatsBar'
import { StockTable } from './components/StockTable'
import { AlertLog } from './components/AlertLog'
import { ChartModal } from './components/ChartModal'
import { useStocks } from './hooks/useStocks'
import { useAlerts } from './hooks/useAlerts'

export default function App() {
  const { stocks, loading, scanning, error, scannedAt, sortBy, order, toggleSort, scan } = useStocks()
  const { alerts, loading: alertsLoading } = useAlerts()
  const [selected, setSelected] = useState(null)

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      <Header scanning={scanning} onScan={scan} scannedAt={scannedAt} />

      <main className="flex-1 max-w-screen-2xl mx-auto w-full px-4 sm:px-6 py-6 space-y-5">
        {error && (
          <div className="card px-4 py-3 border-red-500/30 bg-red-500/5 text-red-400 text-sm">
            Error: {error}
          </div>
        )}

        <StatsBar stocks={stocks} />

        <div className="flex flex-col lg:flex-row gap-5">
          {/* Main table — takes most of the width */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
                Stock Universe <span className="text-zinc-600 font-normal">({stocks.length} tracked)</span>
              </h2>
              <p className="text-xs text-zinc-600">Click a row to open chart</p>
            </div>
            <StockTable
              stocks={stocks}
              loading={loading}
              sortBy={sortBy}
              order={order}
              onSort={toggleSort}
              onSelect={setSelected}
            />
          </div>

          {/* Alert sidebar */}
          <div className="w-full lg:w-80 shrink-0" style={{ minHeight: 400 }}>
            <div className="sticky top-20">
              <div className="mb-2">
                <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">Alert History</h2>
              </div>
              <div style={{ maxHeight: 600 }}>
                <AlertLog alerts={alerts} loading={alertsLoading} />
              </div>
            </div>
          </div>
        </div>

        <footer className="pt-4 pb-2 text-center text-xs text-zinc-700">
          InvestingBeta · Data via yfinance · Not financial advice · Scores update every 30 min during market hours
        </footer>
      </main>

      {selected && <ChartModal stock={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
