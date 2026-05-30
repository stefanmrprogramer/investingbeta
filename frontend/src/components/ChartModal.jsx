import { useEffect, useRef, useState } from 'react'
import { createChart, CrosshairMode, LineStyle } from 'lightweight-charts'
import { X, TrendingUp, Activity } from 'lucide-react'
import { api } from '../lib/api'
import { fmt, exchangeFlag, scoreColor } from '../lib/utils'
import { ScoreBar } from './ScoreBar'

const PERIODS = ['1mo', '3mo', '6mo', '1y', '2y']

const CHART_OPTS = {
  layout: {
    background: { color: '#09090b' },
    textColor: '#a1a1aa',
    fontSize: 11,
  },
  grid: {
    vertLines: { color: '#18181b' },
    horzLines: { color: '#18181b' },
  },
  crosshair: { mode: CrosshairMode.Normal },
  rightPriceScale: { borderColor: '#27272a', scaleMargins: { top: 0.05, bottom: 0.05 } },
  timeScale: { borderColor: '#27272a', timeVisible: true, secondsVisible: false },
}

function useLWChart(containerRef, bars) {
  const chartRef = useRef(null)
  const seriesRef = useRef({})

  useEffect(() => {
    if (!containerRef.current || bars.length === 0) return
    if (chartRef.current) chartRef.current.remove()

    const el = containerRef.current
    const chart = createChart(el, { ...CHART_OPTS, width: el.clientWidth, height: el.clientHeight })
    chartRef.current = chart

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#34d399', downColor: '#f87171',
      borderUpColor: '#34d399', borderDownColor: '#f87171',
      wickUpColor: '#34d399', wickDownColor: '#f87171',
    })
    candleSeries.setData(bars.map(b => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close })))

    // EMAs
    const ema20 = chart.addLineSeries({ color: '#818cf8', lineWidth: 1, title: 'EMA20' })
    ema20.setData(bars.filter(b => b.ema20).map(b => ({ time: b.time, value: b.ema20 })))

    const ema50 = chart.addLineSeries({ color: '#fb923c', lineWidth: 1, title: 'EMA50' })
    ema50.setData(bars.filter(b => b.ema50).map(b => ({ time: b.time, value: b.ema50 })))

    const ema200 = chart.addLineSeries({ color: '#e879f9', lineWidth: 1, title: 'EMA200' })
    ema200.setData(bars.filter(b => b.ema200).map(b => ({ time: b.time, value: b.ema200 })))

    // Bollinger Bands
    const bbUpper = chart.addLineSeries({ color: 'rgba(148,163,184,0.4)', lineWidth: 1, lineStyle: LineStyle.Dashed })
    bbUpper.setData(bars.filter(b => b.bb_upper).map(b => ({ time: b.time, value: b.bb_upper })))
    const bbLower = chart.addLineSeries({ color: 'rgba(148,163,184,0.4)', lineWidth: 1, lineStyle: LineStyle.Dashed })
    bbLower.setData(bars.filter(b => b.bb_lower).map(b => ({ time: b.time, value: b.bb_lower })))
    const bbMid = chart.addLineSeries({ color: 'rgba(148,163,184,0.25)', lineWidth: 1 })
    bbMid.setData(bars.filter(b => b.bb_middle).map(b => ({ time: b.time, value: b.bb_middle })))

    seriesRef.current = { candleSeries, ema20, ema50, ema200 }
    chart.timeScale().fitContent()

    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: el.clientWidth, height: el.clientHeight })
    })
    ro.observe(el)
    return () => { ro.disconnect(); chart.remove() }
  }, [bars])

  return seriesRef
}

function SubChart({ bars, dataKey, label, color, height = 100 }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current || bars.length === 0) return
    const el = ref.current
    const chart = createChart(el, { ...CHART_OPTS, width: el.clientWidth, height: el.clientHeight })
    const series = chart.addLineSeries({ color, lineWidth: 2, title: label })
    series.setData(bars.filter(b => b[dataKey] != null).map(b => ({ time: b.time, value: b[dataKey] })))

    if (dataKey === 'rsi') {
      const ob = chart.addLineSeries({ color: 'rgba(248,113,113,0.4)', lineWidth: 1, lineStyle: LineStyle.Dashed })
      ob.setData(bars.map(b => ({ time: b.time, value: 70 })))
      const os = chart.addLineSeries({ color: 'rgba(52,211,153,0.4)', lineWidth: 1, lineStyle: LineStyle.Dashed })
      os.setData(bars.map(b => ({ time: b.time, value: 30 })))
    }

    if (dataKey === 'macd') {
      const sig = chart.addLineSeries({ color: '#fb923c', lineWidth: 1.5, title: 'Signal' })
      sig.setData(bars.filter(b => b.macd_signal != null).map(b => ({ time: b.time, value: b.macd_signal })))
      const hist = chart.addHistogramSeries({
        color: '#34d399', priceFormat: { type: 'price', precision: 5, minMove: 0.00001 }
      })
      hist.setData(bars.filter(b => b.macd_diff != null).map(b => ({
        time: b.time, value: b.macd_diff,
        color: b.macd_diff >= 0 ? 'rgba(52,211,153,0.6)' : 'rgba(248,113,113,0.6)',
      })))
    }

    chart.timeScale().fitContent()
    const ro = new ResizeObserver(() => chart.applyOptions({ width: el.clientWidth, height: el.clientHeight }))
    ro.observe(el)
    return () => { ro.disconnect(); chart.remove() }
  }, [bars, dataKey, color])

  return <div ref={ref} style={{ height }} className="w-full" />
}

function IndicatorPill({ label, value, color = 'text-zinc-300' }) {
  return (
    <div className="flex flex-col items-center bg-zinc-800/60 rounded-lg px-3 py-2 gap-0.5">
      <span className="text-zinc-500 text-xs">{label}</span>
      <span className={`font-mono font-bold text-sm ${color}`}>{value}</span>
    </div>
  )
}

export function ChartModal({ stock, onClose }) {
  const containerRef = useRef(null)
  const [bars, setBars] = useState([])
  const [period, setPeriod] = useState('6mo')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.chart(stock.ticker, period)
      .then(data => setBars(data.bars || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [stock.ticker, period])

  useLWChart(containerRef, bars)

  const latest = stock

  return (
    <div className="fixed inset-0 z-50 flex items-stretch bg-zinc-950/90 backdrop-blur">
      <div className="flex flex-col w-full max-w-screen-2xl mx-auto bg-zinc-950 border-x border-zinc-800">
        {/* Header */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">{exchangeFlag(stock.exchange)}</span>
            <div>
              <h2 className="text-xl font-bold font-mono text-zinc-100">{stock.ticker}</h2>
              <p className="text-xs text-zinc-500">{stock.name} · {stock.exchange}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-2">
            {PERIODS.map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${period === p ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-zinc-400 hover:text-zinc-200 border border-transparent'}`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <div className="w-36 hidden sm:block">
              <ScoreBar score={stock.score} />
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Indicator pills */}
        <div className="flex flex-wrap gap-2 px-6 py-3 border-b border-zinc-800 shrink-0">
          <IndicatorPill label="Price" value={`${fmt(latest.close, 2)} ${latest.currency || ''}`} color="text-zinc-100" />
          <IndicatorPill label="RSI(14)" value={fmt(latest.rsi, 1)} color={latest.rsi < 30 ? 'text-emerald-400' : latest.rsi > 70 ? 'text-red-400' : 'text-zinc-200'} />
          <IndicatorPill label="MACD" value={fmt(latest.macd, 4)} color={latest.macd > 0 ? 'text-emerald-400' : 'text-red-400'} />
          <IndicatorPill label="MACD Δ" value={(latest.macd_diff > 0 ? '+' : '') + fmt(latest.macd_diff, 4)} color={latest.macd_diff > 0 ? 'text-emerald-400' : 'text-red-400'} />
          <IndicatorPill label="EMA20" value={fmt(latest.ema20, 2)} />
          <IndicatorPill label="EMA50" value={fmt(latest.ema50, 2)} />
          <IndicatorPill label="EMA200" value={fmt(latest.ema200, 2)} />
          <IndicatorPill label="ATR" value={fmt(latest.atr, 2)} />
          <IndicatorPill label="P/E" value={latest.pe_ratio ? fmt(latest.pe_ratio, 1) : '—'} />
        </div>

        {/* Charts */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 min-h-0">
          {loading ? (
            <div className="flex items-center justify-center h-48 text-zinc-500 gap-2">
              <div className="w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
              Loading chart data…
            </div>
          ) : (
            <>
              <div>
                <p className="text-xs text-zinc-500 mb-1 flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3" /> Candlestick · EMA20/50/200 · Bollinger Bands
                </p>
                <div ref={containerRef} className="w-full rounded-lg overflow-hidden border border-zinc-800" style={{ height: 320 }} />
              </div>

              <div>
                <p className="text-xs text-zinc-500 mb-1 flex items-center gap-1.5">
                  <Activity className="w-3 h-3" /> RSI (14)
                </p>
                <div className="rounded-lg overflow-hidden border border-zinc-800">
                  <SubChart bars={bars} dataKey="rsi" label="RSI" color="#818cf8" height={120} />
                </div>
              </div>

              <div>
                <p className="text-xs text-zinc-500 mb-1 flex items-center gap-1.5">
                  <Activity className="w-3 h-3" /> MACD (12, 26, 9)
                </p>
                <div className="rounded-lg overflow-hidden border border-zinc-800">
                  <SubChart bars={bars} dataKey="macd" label="MACD" color="#34d399" height={120} />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Score breakdown */}
        <div className="px-6 py-3 border-t border-zinc-800 shrink-0">
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="text-zinc-500">Score breakdown:</span>
            {[
              { label: 'RSI zone', pts: stock.breakdown?.rsi_pts },
              { label: 'MACD cross', pts: stock.breakdown?.macd_pts },
              { label: 'EMA50 above', pts: stock.breakdown?.ema_pts },
              { label: 'BB squeeze', pts: stock.breakdown?.bb_pts },
              { label: 'OBV trend', pts: stock.breakdown?.obv_pts },
              { label: 'Volume', pts: stock.breakdown?.vol_pts },
            ].map(({ label, pts }) => (
              <span key={label} className={pts > 0 ? 'text-emerald-400' : 'text-zinc-600'}>
                {label}: <strong>+{pts || 0}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
