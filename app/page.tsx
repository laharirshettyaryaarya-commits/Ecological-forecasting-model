'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import OrbitalHeroArt from '../components/orbital-hero-art'
import CelestialTideOverview from '@/components/celestial-tide-overview'
import NavagrahaAstrolabe from '@/components/navagraha-astrolabe'
import IndiaRiskExplorer from '@/components/india-risk-explorer'
import { COASTAL_STATES, INDIAN_REGIONS } from '@/lib/kala/regions'

type DatasetSummary = { id: string; name: string; stateCode: string; regionName: string; rowCount: number }
type DatasetResponse = { datasets: DatasetSummary[] }
type ForecastPoint = { date: string; value: number; lower: number; upper: number }
type ModelRunSignal = {
  id: string
  stateCode: string
  regionName: string
  targetColumn: string
  metrics: { rmse: number; testEnd: string; holdoutSamples: number }
  forecast: ForecastPoint[]
  createdAt: string
}
type ModelRunResponse = { runs: ModelRunSignal[] }
import { Activity, ArrowUpRight, Bell, CalendarDays, ChevronDown, CircleHelp, CloudRain, Crosshair, Database, FlaskConical, Layers3, LocateFixed, MapPin, Menu, Orbit, Radio, RefreshCw, Satellite, Search, Settings2, ShieldAlert, Waves, X } from 'lucide-react'

const cities = [
  { name: 'Mangaluru', district: 'Dakshina Kannada', lat: '12.91° N', lon: '74.86° E' },
  { name: 'Udupi', district: 'Udupi', lat: '13.34° N', lon: '74.74° E' },
  { name: 'Karwar', district: 'Uttara Kannada', lat: '14.81° N', lon: '74.13° E' },
  { name: 'Mysuru', district: 'Mysuru', lat: '12.30° N', lon: '76.64° E' },
  { name: 'Mandya', district: 'Mandya', lat: '12.52° N', lon: '76.90° E' },
]
const stations = [
  { name: 'Karwar', x: 20, y: 20 },
  { name: 'Udupi', x: 32, y: 43 },
  { name: 'Mangaluru', x: 42, y: 59 },
  { name: 'Mysuru', x: 65, y: 62 },
  { name: 'Mandya', x: 73, y: 47 },
]
const EMPTY_DATASETS: DatasetSummary[] = []
const EMPTY_MODEL_RUNS: ModelRunSignal[] = []

async function fetchDashboardData<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error ?? 'The research workspace could not be refreshed.')
  return payload as T
}

function targetLabel(target: string) {
  return ({ precipitation_mm: 'Rainfall', temperature_c: 'Air temperature', humidity_pct: 'Humidity', tide_m: 'Tide', sst_c: 'Sea-surface temperature', soil_moisture_pct: 'Soil moisture' } as Record<string, string>)[target] ?? target
}

function targetUnit(target: string) {
  return ({ precipitation_mm: 'mm/day', temperature_c: '°C', humidity_pct: '%', tide_m: 'm', sst_c: '°C', soil_moisture_pct: '%' } as Record<string, string>)[target] ?? ''
}

function Card({ children, className = '', id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`glass-card ${className}`}>{children}</section>
}
function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="section-label">{children}</div>
}

function KarnatakaMap({ active, onSelect, showConnections, onReset }: { active: string; onSelect: (name: string) => void; showConnections: boolean; onReset: () => void }) {
  return <div className="map-shell">
    <div className="map-grid" />
    <div className="map-hud-top"><span>PROJECT SHASTRA PLOT</span><span><i/> STATUS · VISUAL PREVIEW</span></div>
    <svg className="map-land" viewBox="0 0 580 450" role="img" aria-label="Schematic Karnataka weather node map">
      <defs><linearGradient id="land" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#162d32"/><stop offset="1" stopColor="#18202c"/></linearGradient><filter id="mapGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <path d="M142 28 222 46 255 73 329 85 350 127 402 142 412 178 445 193 431 230 455 267 429 305 421 349 383 381 371 422 334 435 312 413 277 420 255 391 218 399 194 371 159 380 145 349 123 330 131 296 108 266 121 235 103 211 116 178 107 147 126 119 115 91 137 68Z" fill="url(#land)" stroke="#718074" strokeOpacity=".52" strokeWidth="1.5"/>
      <path d="M156 67 171 121 158 166 179 213 168 260 191 304 180 357" fill="none" stroke="#d5aa63" strokeOpacity=".25" strokeWidth="1" strokeDasharray="3 6"/>
      <path d="M208 101 292 122 355 153 390 184M181 221 259 247 352 220M193 331 253 294 348 317M251 131 269 205 278 282 305 373" fill="none" stroke="#7d958c" strokeOpacity=".19" strokeWidth="1"/>
      <path d="M0 0h98v450H0z" fill="#092029" fillOpacity=".65"/><path d="M97 0c15 45-13 66 7 105s-14 60 2 98-10 54 3 92-14 60-6 155" fill="none" stroke="#00dce9" strokeOpacity=".19" strokeWidth="2"/>
      <path d="M160 89 Q208 190 251 311 M175 173 Q210 211 251 311 M189 224 Q217 250 251 311 M251 311 Q315 303 354 256 M260 231 Q306 229 354 256" fill="none" stroke="#00e5ed" strokeWidth="1.5" strokeDasharray="5 6" strokeOpacity={showConnections ? '.5' : '0'} className="flow-line"/>
      <path d="M110 340 Q190 316 251 311" fill="none" stroke="#f5a623" strokeOpacity=".38" strokeWidth="1" strokeDasharray="2 7"/>
      <text x="22" y="218" fill="#3e7b84" fontSize="9" letterSpacing="3" transform="rotate(-90 22 218)">ARABIAN SEA</text>
      <text x="302" y="76" fill="#718579" fontSize="8" letterSpacing="2">KARNATAKA</text>
      {stations.map((s) => <g key={s.name} onClick={() => onSelect(s.name)} className="map-node" role="button" tabIndex={0} aria-label={`Select ${s.name}`} onKeyDown={(e) => { if (e.key === 'Enter') onSelect(s.name) }}><circle cx={s.x * 5.8} cy={s.y * 4.5} r={active === s.name ? 13 : 9} fill={active === s.name ? '#f5a623' : '#00f0ff'} fillOpacity=".13" stroke={active === s.name ? '#f5a623' : '#00e5ed'} strokeOpacity=".6"/><circle cx={s.x * 5.8} cy={s.y * 4.5} r="3.3" fill={active === s.name ? '#ffcb6b' : '#65faff'} filter="url(#mapGlow)"/><text x={s.x * 5.8 + 12} y={s.y * 4.5 - 5} fill="#e3e9e8" fontSize="10" fontWeight="600">{s.name}</text></g>)}
    </svg>
    <div className="map-status"><div className="map-stage-copy"><small>STAGE 02 / 11</small><b>GEOGRAPHY PLOT</b></div><div className="map-stage-meter" aria-hidden="true"><span/></div><div className="map-network-status"><span className="live-dot"/> GRAPH NETWORK <i/> 05 NODES <i/> 04 ACTIVE EDGES</div></div>
    <div className="map-legend"><span><i className="legend-cyan"/> Coastal station</span><span><i className="legend-gold"/> Selected node</span></div>
    <button type="button" className="map-control" aria-label="Reset map selection to Mangaluru" title="Reset map selection" onClick={onReset}><LocateFixed size={15}/></button>
  </div>
}
function WaveChart({ forecast, label }: { forecast: ForecastPoint[]; label: string }) {
  if (!forecast.length) return <svg className="wave-chart" viewBox="0 0 600 190" role="img" aria-label="No persisted forecast is available"><text x="300" y="95" textAnchor="middle" fill="#8c91a0" fontSize="13">Run an experiment to chart saved forecasts.</text></svg>

  const values = forecast.map((point) => point.value)
  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  const padding = Math.max((maximum - minimum) * 0.12, Math.abs(maximum) * 0.05, 0.1)
  const chartMinimum = minimum - padding
  const chartMaximum = maximum + padding
  const coords = forecast.map((point, index) => {
    const x = forecast.length === 1 ? 300 : index * (600 / (forecast.length - 1))
    const y = 170 - ((point.value - chartMinimum) / (chartMaximum - chartMinimum)) * 145
    return { x, y }
  })
  const points = coords.map(({ x, y }) => `${x},${y}`).join(' ')

  return <svg className="wave-chart" viewBox="0 0 600 190" preserveAspectRatio="none" role="img" aria-label={`${label} model forecast for ${forecast.length} days`}>
    {[25, 61, 97, 133, 169].map((y) => <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#ffffff" strokeOpacity=".07" strokeDasharray="3 6"/>)}
    <polyline points={points} fill="none" stroke="#00e5ed" strokeWidth="2.4" vectorEffect="non-scaling-stroke"/>
    {coords.map(({ x, y }, index) => <circle key={forecast[index].date} cx={x} cy={y} r="4" fill="#10131d" stroke="#65faff" strokeWidth="2"/>)}
  </svg>
}
export default function Page() {
  const [city, setCity] = useState('Mangaluru')
  const [regionalStateCode, setRegionalStateCode] = useState('KA')
  const [range, setRange] = useState('7D')
  const [menuOpen, setMenuOpen] = useState(false)
  const [showNotice, setShowNotice] = useState(false)
  const [showDataBanner, setShowDataBanner] = useState(true)
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showMethodology, setShowMethodology] = useState(false)
  const [showConnections, setShowConnections] = useState(true)
  const [updated, setUpdated] = useState<string | null>(null)
  const selected = useMemo(() => cities.find((item) => item.name === city) ?? cities[0], [city])
  const { data: datasetData, error: datasetError, isValidating: datasetsValidating, mutate: refreshDatasets } = useSWR<DatasetResponse>('/api/datasets', fetchDashboardData, {
    refreshInterval: 60_000,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
  })
  const { data: modelRunData, error: modelRunError, isValidating: runsValidating, mutate: refreshRuns } = useSWR<ModelRunResponse>('/api/model-runs', fetchDashboardData, {
    refreshInterval: 30_000,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
  })
  const datasets = datasetData?.datasets ?? EMPTY_DATASETS
  const modelRuns = modelRunData?.runs ?? EMPTY_MODEL_RUNS
  const latestRun = modelRuns[0]
  const rainfallRun = modelRuns.find((run) => run.stateCode === 'KA' && run.targetColumn === 'precipitation_mm')
  const latestForecast = latestRun?.forecast[0]
  const visibleForecast = latestRun?.forecast.slice(0, Number.parseInt(range, 10)) ?? []
  const forecastLabels = visibleForecast.length ? [...new Set([visibleForecast[0].date, visibleForecast[Math.floor((visibleForecast.length - 1) / 2)].date, visibleForecast[visibleForecast.length - 1].date])] : []
  const forecastValues = visibleForecast.map((point) => point.value)
  const forecastMinimum = forecastValues.length ? Math.min(...forecastValues) : 0
  const forecastMaximum = forecastValues.length ? Math.max(...forecastValues) : 0
  const forecastSpan = forecastMaximum - forecastMinimum || 1
  const forecastAxisLabels = [1, 0.75, 0.5, 0.25, 0].map((fraction) => (forecastMinimum + forecastSpan * fraction).toFixed(1))
  const rainWindow = rainfallRun?.forecast.find((point) => point.value >= 12 && point.value <= 50)
  const karnatakaDatasetCount = datasets.filter((dataset) => dataset.stateCode === 'KA').length
  const isRefreshing = datasetsValidating || runsValidating
  const backendError = datasetError ?? modelRunError
  const regionalSignals = useMemo(() => ['precipitation_mm', 'tide_m'].flatMap((targetColumn) => (targetColumn === 'tide_m' ? COASTAL_STATES : INDIAN_REGIONS).flatMap((state) => {
    const run = modelRunData?.runs.find((item) => item.stateCode === state.code && item.targetColumn === targetColumn)
    const peak = run?.forecast.length ? run.forecast.reduce((current, point) => point.value > current.value ? point : current) : undefined
    return peak ? [{ stateName: state.name, targetColumn, value: peak.value, date: peak.date }] : []
  }).sort((a, b) => b.value - a.value).slice(0, 2)), [modelRunData?.runs])
  async function refreshSignals() {
    const results = await Promise.allSettled([refreshDatasets(), refreshRuns()])
    if (results.every((result) => result.status === 'fulfilled')) {
      setUpdated(new Date().toLocaleTimeString('en-IN', { hour12: false, timeZone: 'Asia/Kolkata' }) + ' IST')
    }
  }
  const workspacePages = [
    { label: 'Regional coverage', href: '/workspace/coastal-states' },
    { label: 'Dataset library', href: '/workspace/dataset-library' },
    { label: 'JPL positions', href: '/workspace/jpl-positions' },
    { label: 'ST-GNN lab', href: '/workspace/st-gnn-lab' },
    { label: 'Forecasts', href: '/workspace/forecasts' },
    { label: 'Field windows', href: '/workspace/field-windows' },
  ]
  const matchingPages = workspacePages.filter((page) => page.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))
  const nextRange = range === '3D' ? '7D' : range === '7D' ? '14D' : '3D'

  return <main className="dashboard-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <Link href="#overview" className="brand"><div className="brand-mark"><span>EF</span><i/></div><div><strong>ECOLOGICAL FORECASTING</strong><small>RESEARCH WORKSPACE</small></div></Link>
      <div className="workspace-label">RESEARCH SEQUENCE <span>05</span></div>
      <nav className="side-nav" aria-label="Main navigation">
        <Link className="nav-item selected" href="#overview"><Activity size={16}/> Overview <span className="nav-indicator"/></Link>
        <Link className="nav-item" href="/workspace/coastal-states"><MapPin size={16}/> Regional coverage</Link>
        <Link className="nav-item" href="/workspace/dataset-library"><Database size={16}/> Dataset library</Link>
        <Link className="nav-item" href="/workspace/jpl-positions"><Orbit size={16}/> JPL positions</Link>
        <Link className="nav-item" href="/workspace/st-gnn-lab"><FlaskConical size={16}/> ST-GNN lab</Link>
        <Link className="nav-item" href="/workspace/forecasts"><Waves size={16}/> Forecasts</Link>
        <Link className="nav-item" href="/workspace/field-windows"><CalendarDays size={16}/> Field windows</Link>
      </nav>
      <div className="sidebar-bottom">
        <div className="sync-card"><div className="sync-icon"><Satellite size={16}/></div><div><b>WORKSPACE MODE</b><span><i className="live-dot"/> Shared by link</span></div><ChevronDown size={13}/></div>
        <div className="user-profile"><div className="avatar">EF</div><div><b>India coastal study</b><small>Shared research workspace</small></div><Settings2 size={15}/></div>
      </div>
    </aside>
    {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="main-content" id="overview">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={19}/></button><span className="breadcrumb">ECOLOGICAL FORECASTING <span>/</span> <b>Shared research workspace</b></span><span className="env-tag"><i/> PROTOTYPE</span></div><div className="topbar-right"><div className="clock"><span className="live-dot"/> RESEARCH WORKSPACE <b>SHARED</b></div><button type="button" className="icon-button" title="Search workspace" aria-label="Search workspace" aria-expanded={showSearch} aria-controls="overview-search" onClick={() => setShowSearch((open) => !open)}><Search size={16}/></button><button className="icon-button alert-icon" title="Regional signal watch" aria-label="Regional signal watch" aria-expanded={showNotice} aria-controls="regional-signal-popover" onClick={() => setShowNotice(!showNotice)}><Bell size={16}/><i/></button><div className="top-avatar">KS</div></div></header>
      {showSearch && <section className="notice-pop" id="overview-search" aria-label="Search workspace">
        <div className="notice-pop-heading"><div><b>Search workspace</b><span>Open a research section</span></div><button type="button" onClick={() => setShowSearch(false)} aria-label="Close search">×</button></div>
        <label className="quick-search-field"><Search size={15}/><input type="search" autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search sections…" aria-label="Search dashboard sections"/></label>
        <div className="quick-search-results">{matchingPages.length ? matchingPages.map((page) => <Link key={page.href} href={page.href} onClick={() => setShowSearch(false)}>{page.label}<span>Open section</span></Link>) : <p>No matching dashboard sections.</p>}</div>
      </section>}
      {showNotice && <section className="notice-pop" id="regional-signal-popover" aria-label="Regional model signal watch" aria-live="polite"><div className="notice-pop-heading"><div><b>Regional model watch</b><span>Highest available signal peaks</span></div><button type="button" onClick={() => setShowNotice(false)} aria-label="Dismiss regional signal watch">×</button></div>{regionalSignals.length ? <div className="notice-signal-list">{regionalSignals.map((signal) => <div className="notice-signal" key={`${signal.targetColumn}-${signal.stateName}`}><span>{signal.targetColumn === 'precipitation_mm' ? 'RAINFALL' : 'TIDE'}</span><b>{signal.stateName}</b><small>{signal.value.toFixed(2)} {signal.targetColumn === 'precipitation_mm' ? 'mm/day' : 'm'} · {signal.date}</small></div>)}</div> : <p className="notice-pop-empty">No evaluated coastal rainfall or tide runs are available yet.</p>}<p className="notice-pop-caveat">Model-relative peaks are not official alerts. Flood probability and regional snowfall are not currently modelled.</p><Link href="/workspace/coastal-states" onClick={() => setShowNotice(false)}>Open regional map <span>↗</span></Link></section>}
      <div className="content-wrap">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> ECOLOGICAL FORECASTING SYSTEM <span className="eyebrow-line"/></div><h1>Ecological <em className="font-serif">Forecasting System</em></h1><p>Spatio-temporal graph learning across weather, tides, crop yields, and planetary ephemerides.</p></div><div className="heading-actions"><button className="outline-button" onClick={() => void refreshSignals()} disabled={isRefreshing}><RefreshCw size={14} className={isRefreshing ? 'spin' : undefined}/> {isRefreshing ? 'Syncing data' : 'Refresh data'}</button><button type="button" className="period-button" aria-label={`Change forecast range, currently ${range}`} onClick={() => setRange(nextRange)}><CalendarDays size={14}/> {range} <ChevronDown size={13}/></button></div></div>
        {showDataBanner && <div className={`data-banner ${backendError ? 'data-banner-error' : ''}`} role={backendError ? 'alert' : 'status'} aria-live="polite"><div className="banner-icon"><CircleHelp size={15}/></div><span>{backendError ? <><b>Backend connection issue.</b> {backendError.message} Use Refresh data to retry.</> : datasetData && modelRunData ? <><b>Live backend connected.</b> {datasets.length} saved datasets and {modelRuns.length} evaluated model runs are loaded from the shared workspace. Forecasts are research output, not official warnings.</> : <><b>Connecting to the research backend.</b> Loading saved datasets and model runs from the shared workspace…</>}</span><button onClick={() => setShowDataBanner(false)} aria-label="Dismiss connection status"><X size={14}/></button></div>}
        <section className="editorial-hero" aria-labelledby="editorial-hero-title">
          <div className="editorial-copy"><span className="editorial-kicker">THREE RESEARCH OUTCOMES · SPATIO-TEMPORAL GRAPH LEARNING</span><h2 id="editorial-hero-title">Forecasts for <em>life on the coast.</em></h2><p>Test a spatio-temporal graph neural network on historical weather, tide, crop-yield, and planetary ephemeris data to investigate: seasonal monsoon and extreme-weather timing; coastal high-tide and flood-risk signals; and candidate sowing or harvest dates (Muhurta). These are research targets, not established causal effects or official advisories; predictions depend on available datasets and evaluated model runs.</p><Link href="/workspace/st-gnn-lab" className="editorial-link">Explore the ST-GNN lab <span aria-hidden="true">↗</span></Link></div>
          <div className="editorial-art"><OrbitalHeroArt/><span className="art-caption">SOLAR SYSTEM <i/> ILLUSTRATIVE ORBITS · NOT TO SCALE</span></div>
        </section>
        <div className="overview-jump-grid" aria-label="Research workspace sections">
          <Link href="/workspace/coastal-states"><MapPin size={16}/><span><b>Regional coverage</b><small>Browse every state and union territory</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/dataset-library"><Database size={16}/><span><b>Dataset library</b><small>Import and curate observations</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/jpl-positions"><Orbit size={16}/><span><b>JPL positions</b><small>Query live planetary ephemerides</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/st-gnn-lab"><FlaskConical size={16}/><span><b>ST-GNN lab</b><small>Configure and evaluate experiments</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/forecasts"><Waves size={16}/><span><b>Forecasts</b><small>Inspect holdout results and uncertainty</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/field-windows"><CalendarDays size={16}/><span><b>Field windows</b><small>Screen model rainfall windows</small></span><span aria-hidden="true">↗</span></Link>
        </div>
        <CelestialTideOverview runs={modelRuns}/>
        <section className="overview-region-map" aria-label="Regional color map of India">
          <IndiaRiskExplorer runs={modelRuns} selectedStateCode={regionalStateCode} onSelectState={setRegionalStateCode}/>
          <div className="overview-map-link"><span>RGB signal scale is relative to available regional model runs, not an official hazard classification.</span><Link href="/workspace/coastal-states">Open full regional explorer <ArrowUpRight size={13}/></Link></div>
        </section>
        <div className="metrics-grid" aria-label="Live research metrics">
          <Card className="metric-card"><div className="metric-top"><span>SAVED DATASETS</span><div className="metric-icon cyan"><Database size={15}/></div></div><div className="metric-number">{datasetData ? datasets.length : '—'}</div><div className="metric-foot">Persisted observation histories</div></Card>
          <Card className="metric-card"><div className="metric-top"><span>EVALUATED MODEL RUNS</span><div className="metric-icon blue"><FlaskConical size={15}/></div></div><div className="metric-number">{modelRunData ? modelRuns.length : '—'}</div><div className="metric-foot">Saved chronological evaluations</div></Card>
          <Card className="metric-card"><div className="metric-top"><span>LATEST HOLDOUT RMSE</span><div className="metric-icon gold"><Activity size={15}/></div></div><div className="metric-number">{latestRun ? latestRun.metrics.rmse.toFixed(2) : '—'}</div><div className="metric-foot">{latestRun ? `${targetLabel(latestRun.targetColumn)} · tested through ${latestRun.metrics.testEnd}` : 'No evaluated run available'}</div></Card>
          <Card className="metric-card"><div className="metric-top"><span>NEXT SAVED FORECAST</span><div className="metric-icon violet"><CloudRain size={15}/></div></div><div className="metric-number">{latestForecast ? latestForecast.value.toFixed(2) : '—'}{latestForecast && targetUnit(latestRun?.targetColumn ?? '') && <small> {targetUnit(latestRun?.targetColumn ?? '')}</small>}</div><div className="metric-foot">{latestForecast ? `${targetLabel(latestRun?.targetColumn ?? '')} · ${latestForecast.date}` : 'No saved forecast available'}</div></Card>
        </div>
        <div className="hero-grid">
          <Card className="astrolabe-card"><div className="card-header"><div><SectionLabel><span className="label-gold"/> LIVE CELESTIAL MECHANICS</SectionLabel><h2>Navagraha <span>astrolabe</span></h2></div><Link className="tiny-menu" href="/workspace/jpl-positions" aria-label="Open full JPL positions"><Layers3 size={15}/></Link></div><NavagrahaAstrolabe region={city}/></Card>
          <Card className="map-card" id="network"><div className="card-header map-header"><div><SectionLabel><span className="label-cyan"/> SAVED RESEARCH DATA</SectionLabel><h2>Regional <span>coverage</span></h2><p>Dataset and model history · Karnataka, IN</p></div><button type="button" className="map-layer" aria-pressed={showConnections} onClick={() => setShowConnections((visible) => !visible)}><Crosshair size={14}/> {showConnections ? 'Network view' : 'Stations only'} <ChevronDown size={12}/></button></div><div className="map-content"><KarnatakaMap active={city} onSelect={setCity} showConnections={showConnections} onReset={() => setCity('Mangaluru')}/></div><div className="map-footer"><div className="selected-place"><div className="place-pin"><Crosshair size={14}/></div><div><b>{selected.name} <span>· {selected.district}</span></b><small>{selected.lat} &nbsp; / &nbsp; {selected.lon}</small></div></div><div className="map-stat"><small>REGIONAL DATASETS</small><b>{karnatakaDatasetCount}</b></div><div className="map-stat"><small>HOLDOUT RMSE</small><b>{rainfallRun ? rainfallRun.metrics.rmse.toFixed(2) : '—'}</b></div></div></Card>
        </div>
        <div className="bottom-grid" id="forecast">
          <Card className="chart-card"><div className="chart-heading"><div><SectionLabel><span className="label-cyan"/> SAVED MODEL OUTPUT</SectionLabel><h2>{latestRun ? targetLabel(latestRun.targetColumn) : 'Regional'} <span>forecast</span></h2></div><div className="range-switch" role="group" aria-label="Forecast display horizon">{['3D','7D','14D'].map((item) => <button key={item} type="button" onClick={() => setRange(item)} aria-pressed={range === item} className={range === item ? 'active-range' : ''}>{item}</button>)}</div></div><div className="chart-legend"><span><i className="legend-cyan"/> {latestRun ? targetLabel(latestRun.targetColumn) : 'Model target'} <b>{latestForecast ? `${latestForecast.value.toFixed(2)} ${targetUnit(latestRun?.targetColumn ?? '')}` : 'No saved output'}</b></span><span className="chart-scale">{latestRun ? `HOLDOUT THROUGH ${latestRun.metrics.testEnd}` : 'AWAITING MODEL RUN'}</span></div><div className="chart-wrap"><div className="chart-y-labels">{forecastAxisLabels.map((label, index) => <span key={`${label}-${index}`}>{visibleForecast.length ? label : '—'}</span>)}</div><WaveChart forecast={visibleForecast} label={latestRun ? targetLabel(latestRun.targetColumn) : 'Regional'}/><div className="chart-x-labels">{forecastLabels.length ? forecastLabels.map((label) => <span key={label}>{label.slice(5)}</span>) : <span>Awaiting saved forecast</span>}</div></div><div className="chart-note"><span className="live-dot"/> {latestRun ? `Chronological holdout · RMSE ${latestRun.metrics.rmse.toFixed(2)} ${targetUnit(latestRun.targetColumn)}` : 'No evaluated model run is available.'}<span className="note-detail">Research output · not an official warning</span></div></Card>
          <Card className="muhurta-card" id="muhurta"><div className="muhurta-top"><div><SectionLabel><span className="label-gold"/> RULE-BASED SCREEN · RESEARCH AID</SectionLabel><h2>Rainfall <em>window</em></h2></div><div className="muhurta-seal"><span>12+</span></div></div><p className="muhurta-intro">First saved Karnataka forecast day<br/>between 12 and 50 mm/day.</p><div className="crop-select"><div><span className="crop-symbol"><CloudRain size={14}/></span><div><small>REGIONAL MODEL RUN</small><b>{rainfallRun?.regionName ?? 'Awaiting rainfall run'}</b></div></div><ChevronDown size={14}/></div><div className="window-card"><div className="window-head"><span>FIRST MATCHING FORECAST DAY</span><span className="window-status"><i/> {rainWindow ? 'MODEL MATCH' : 'NO MATCH'}</span></div><div className="window-dates">{rainWindow?.date ?? '—'}</div><div className="confidence-row"><span>FORECAST RAINFALL <b>{rainWindow ? `${rainWindow.value.toFixed(2)} mm/day` : 'Unavailable'}</b></span><span className="confidence-stars">MODEL</span></div></div><div className="muhurta-footer"><span><Database size={13}/> Source <b>Saved run</b></span><span><CircleHelp size={13}/> Not advice <b>Research only</b></span></div></Card>
        </div>
        <div className="alert-strip"><div className="alert-badge"><ShieldAlert size={16}/></div><div className="alert-text"><b>{regionalSignals.length ? `Highest model signal · ${regionalSignals[0].stateName}` : 'Regional model watch'}</b><span>{regionalSignals.length ? `${regionalSignals[0].targetColumn === 'precipitation_mm' ? 'Rainfall' : 'Tide'} peak ${regionalSignals[0].value.toFixed(2)} ${regionalSignals[0].targetColumn === 'precipitation_mm' ? 'mm/day' : 'm'} · relative model output only, not an official alert.` : 'No evaluated regional rainfall or tide runs are available yet.'}</span></div><span className="risk-tag">MODEL WATCH</span><button className="arrow-link" onClick={() => setShowNotice(!showNotice)} aria-label="View regional signal details">↗</button></div>
        <footer className="footer"><span><Radio size={13}/> {isRefreshing ? 'SYNCING WORKSPACE' : 'BACKEND SYNC'} <i/> {updated ?? 'AUTO-REFRESH ON'}</span><span>ECOLOGICAL FORECASTING <b>·</b> SHARED RESEARCH <b>·</b> All-India regional weather · coastal tide coverage</span><button type="button" aria-expanded={showMethodology} aria-controls="overview-methodology" onClick={() => setShowMethodology((open) => !open)}><CircleHelp size={13}/> Data methodology</button></footer>
        {showMethodology && <section className="data-banner" id="overview-methodology" role="status"><div className="banner-icon"><CircleHelp size={15}/></div><span><b>Data methodology.</b> Dataset counts and saved model outputs load from Neon; uploaded CSV files are stored in private Vercel Blob. The forecast chart and rainfall screen use persisted model runs. The map and orbital illustration are schematic, and model output is not an official warning or agronomic advice.</span><button type="button" onClick={() => setShowMethodology(false)} aria-label="Close data methodology"><X size={14}/></button></section>}
      </div>
    </div>
  </main>
}
