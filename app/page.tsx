'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import OrbitalHeroArt from '../components/orbital-hero-art'
import { COASTAL_STATES } from '@/lib/kala/regions'

type ModelRunSignal = { stateCode: string; targetColumn: string; forecast: Array<{ date: string; value: number }> }
type ModelRunResponse = { runs: ModelRunSignal[] }
import { Activity, ArrowDownRight, ArrowUpRight, Bell, CalendarDays, ChevronDown, CircleHelp, CloudRain, Crosshair, Database, Droplets, FlaskConical, Layers3, LocateFixed, MapPin, Menu, Moon, Orbit, Radio, RefreshCw, Satellite, Search, Settings2, ShieldAlert, Sun, Waves, Wind, X } from 'lucide-react'

const cities = [
  { name: 'Mangaluru', district: 'Dakshina Kannada', lat: '12.91° N', lon: '74.86° E', rain: 184, temp: 28, humidity: 82, tide: 2.4, risk: 'Elevated', note: 'Coastal surge watch' },
  { name: 'Udupi', district: 'Udupi', lat: '13.34° N', lon: '74.74° E', rain: 162, temp: 27, humidity: 86, tide: 2.1, risk: 'Moderate', note: 'Monsoon advisory' },
  { name: 'Karwar', district: 'Uttara Kannada', lat: '14.81° N', lon: '74.13° E', rain: 206, temp: 27, humidity: 88, tide: 2.7, risk: 'Elevated', note: 'High tide at 18:42' },
  { name: 'Mysuru', district: 'Mysuru', lat: '12.30° N', lon: '76.64° E', rain: 74, temp: 29, humidity: 68, tide: 0.8, risk: 'Low', note: 'Sowing window open' },
  { name: 'Mandya', district: 'Mandya', lat: '12.52° N', lon: '76.90° E', rain: 91, temp: 30, humidity: 64, tide: 0.7, risk: 'Low', note: 'Soil moisture stable' },
]
const stations = [
  { name: 'Karwar', x: 20, y: 20, value: '206 mm', sub: 'NORTH COAST' },
  { name: 'Udupi', x: 32, y: 43, value: '162 mm', sub: 'COASTAL NODE' },
  { name: 'Mangaluru', x: 42, y: 59, value: '184 mm', sub: 'SOUTH COAST' },
  { name: 'Mysuru', x: 65, y: 62, value: '74 mm', sub: 'INLAND NODE' },
  { name: 'Mandya', x: 73, y: 47, value: '91 mm', sub: 'CAUVERY BASIN' },
]
const chartValues = [22, 27, 24, 35, 29, 45, 39, 52, 44, 60, 49, 68, 57, 77, 62, 72, 59, 85, 68, 78, 57, 68, 49, 60, 44, 55, 37, 49, 31, 42, 26, 38, 20, 33, 17, 27, 13, 24, 10, 18]

function Card({ children, className = '', id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`glass-card ${className}`}>{children}</section>
}
function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="section-label">{children}</div>
}
function Sparkline({ color, values = chartValues }: { color: string; values?: number[] }) {
  const points = values.map((v, i) => `${(i * (100 / (values.length - 1))).toFixed(2)},${(100 - v).toFixed(2)}`).join(' ')
  return <svg className="sparkline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></svg>
}
function Astrolabe({ day }: { day: number }) {
  const rotation = day * 11
  return <div className="astrolabe-wrap" aria-label={`Celestial positions for day ${day + 1}`}>
    <svg className="astrolabe" viewBox="0 0 280 280" role="img" aria-label="Illustrative Navagraha astrolabe with orbital paths and calibration marks">
      <defs>
        <radialGradient id="core"><stop stopColor="#f5a623" stopOpacity=".17"/><stop offset="1" stopColor="#f5a623" stopOpacity="0"/></radialGradient>
        <radialGradient id="cyan-core"><stop stopColor="#64e9ff" stopOpacity=".22"/><stop offset="1" stopColor="#64e9ff" stopOpacity="0"/></radialGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="140" cy="140" r="125" fill="url(#core)"/>
      <circle cx="140" cy="140" r="35" fill="url(#cyan-core)"/>
      <g fill="none" stroke="#e8b863" strokeOpacity=".22">
        <circle cx="140" cy="140" r="122"/><circle cx="140" cy="140" r="105"/><circle cx="140" cy="140" r="77"/><circle cx="140" cy="140" r="51"/>
        <path d="M140 18v244M18 140h244M54 54l172 172M226 54 54 226"/>
      </g>
      <g className="astrolabe-orbit astrolabe-orbit-gold" fill="none" stroke="#f5d061" strokeOpacity=".42">
        <ellipse cx="140" cy="140" rx="111" ry="43" transform="rotate(-28 140 140)"/>
        <ellipse cx="140" cy="140" rx="111" ry="43" transform="rotate(28 140 140)"/>
        <path d="M37 90a116 116 0 0 1 75-49" strokeDasharray="2 5"/>
      </g>
      <g className="astrolabe-orbit astrolabe-orbit-cyan" fill="none" stroke="#64e9ff" strokeOpacity=".3" strokeDasharray="2 6">
        <ellipse cx="140" cy="140" rx="95" ry="31" transform="rotate(90 140 140)"/>
        <ellipse cx="140" cy="140" rx="69" ry="23" transform="rotate(-34 140 140)"/>
      </g>
      <g fill="none" stroke="#00e6ed" strokeOpacity=".17" strokeDasharray="2 6"><circle cx="140" cy="140" r="91"/><circle cx="140" cy="140" r="64"/></g>
      {Array.from({ length: 72 }, (_, i) => <line key={i} x1="140" y1="16" x2="140" y2={i % 6 === 0 ? 28 : i % 3 === 0 ? 23 : 20} stroke={i % 6 === 0 ? "#f5d061" : "#e8b863"} strokeOpacity={i % 6 === 0 ? ".72" : ".4"} strokeWidth={i % 6 === 0 ? ".9" : ".55"} transform={`rotate(${i * 5} 140 140)`} />)}
      <g fill="#c7a968" fontSize="5" fontFamily="monospace" letterSpacing=".3">
        <text x="140" y="37" textAnchor="middle">0°</text><text x="242" y="142" textAnchor="middle">90°</text><text x="140" y="247" textAnchor="middle">180°</text><text x="38" y="142" textAnchor="middle">270°</text>
      </g>
      <g fill="none" stroke="#d7c38d" strokeOpacity=".55" strokeWidth=".7">
        <path d="M89 58 72 47h-16M191 59l17-12h16M199 194l15 12h13M81 194l-14 12H50"/>
      </g>
      <g fill="#b9c4c5" fontSize="5.5" fontFamily="monospace" letterSpacing=".45">
        <text x="53" y="44">SURYA · 0.98 AU</text><text x="226" y="44" textAnchor="end">CHANDRA · 384k KM</text>
        <text x="226" y="216" textAnchor="end">GURU · 5.20 AU</text><text x="50" y="216">SHANI · 9.58 AU</text>
      </g>
      <g transform={`rotate(${rotation} 140 140)`} filter="url(#glow)">
        <circle cx="140" cy="19" r="11" fill="#f5a623" fillOpacity=".1"/><circle cx="140" cy="19" r="7" fill="none" stroke="#f5a623" strokeOpacity=".75"/><circle cx="140" cy="19" r="3.2" fill="#f5d061"/>
        <circle cx="213" cy="140" r="9" fill="#64e9ff" fillOpacity=".12"/><circle cx="213" cy="140" r="6.5" fill="none" stroke="#64e9ff" strokeOpacity=".7"/><circle cx="213" cy="140" r="2.8" fill="#64e9ff"/>
        <circle cx="140" cy="217" r="10" fill="#e79cff" fillOpacity=".1"/><circle cx="140" cy="217" r="7" fill="none" stroke="#e79cff" strokeOpacity=".7"/><circle cx="140" cy="217" r="3" fill="#e79cff"/>
        <circle cx="64" cy="140" r="9" fill="#f8ce78" fillOpacity=".1"/><circle cx="64" cy="140" r="6.5" fill="none" stroke="#f8ce78" strokeOpacity=".7"/><circle cx="64" cy="140" r="2.8" fill="#f8ce78"/>
      </g>
      <circle cx="140" cy="140" r="29" fill="#10131d" stroke="#f5a623" strokeOpacity=".7"/><circle cx="140" cy="140" r="22" fill="none" stroke="#64e9ff" strokeOpacity=".34"/><path d="M140 105v12m0 46v12m-35-35h12m46 0h12" stroke="#64e9ff" strokeOpacity=".45"/>
      <text x="140" y="138" fill="#f5c770" fontSize="12" textAnchor="middle" fontFamily="serif">ॐ</text><text x="140" y="154" fill="#9b8c72" fontSize="6" textAnchor="middle" letterSpacing="1.6">NAVAGRAHA</text>
      <text x="140" y="9" fill="#bf9c5e" fontSize="7" textAnchor="middle" letterSpacing="2">SURYA</text><text x="260" y="143" fill="#bf9c5e" fontSize="7" textAnchor="end" letterSpacing="1.5">CHANDRA</text><text x="140" y="277" fill="#bf9c5e" fontSize="7" textAnchor="middle" letterSpacing="1.5">GURU</text>
    </svg>
    <div className="planet-legend"><span><i className="sun-dot"/> Sun</span><span><i className="moon-dot"/> Moon</span><span><i className="jupiter-dot"/> Jupiter</span><span><i className="saturn-dot"/> Saturn</span></div>
  </div>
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
function WaveChart({ active }: { active: number }) {
  const offset = active % 5
  const rain = chartValues.map((v, i) => Math.min(98, Math.max(8, v + Math.sin(i * .8 + offset) * 9)))
  const tide = chartValues.map((v, i) => Math.max(9, v * .56 + Math.sin(i * .55 + offset) * 8))
  const coords = (values: number[]) => values.map((v, i) => `${i * (600 / (values.length - 1))},${180 - v * 1.48}`).join(' ')
  return <svg className="wave-chart" viewBox="0 0 600 190" preserveAspectRatio="none" role="img" aria-label="Illustrative rainfall and tide forecast trends">
    <defs><linearGradient id="rainFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#00e4ed" stopOpacity=".23"/><stop offset="1" stopColor="#00e4ed" stopOpacity="0"/></linearGradient><linearGradient id="tideFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#f5a623" stopOpacity=".16"/><stop offset="1" stopColor="#f5a623" stopOpacity="0"/></linearGradient></defs>
    {[35, 75, 115, 155].map(y => <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#ffffff" strokeOpacity=".07" strokeDasharray="3 6"/>)}
    <polygon points={`0,190 ${coords(rain)} 600,190`} fill="url(#rainFill)"/><polygon points={`0,190 ${coords(tide)} 600,190`} fill="url(#tideFill)"/>
    <polyline points={coords(rain)} fill="none" stroke="#00e5ed" strokeWidth="2.2" vectorEffect="non-scaling-stroke"/><polyline points={coords(tide)} fill="none" stroke="#f5a623" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke"/>
    <line x1="396" x2="396" y1="10" y2="180" stroke="#f5a623" strokeOpacity=".45" strokeDasharray="3 5"/><circle cx="396" cy={180 - rain[26] * 1.48} r="4" fill="#00e5ed"/><circle cx="396" cy={180 - tide[26] * 1.48} r="3" fill="#f5a623"/>
  </svg>
}
export default function Page() {
  const [day, setDay] = useState(12)
  const [city, setCity] = useState('Mangaluru')
  const [range, setRange] = useState('7D')
  const [menuOpen, setMenuOpen] = useState(false)
  const [showNotice, setShowNotice] = useState(false)
  const [showDataBanner, setShowDataBanner] = useState(true)
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showMethodology, setShowMethodology] = useState(false)
  const [showConnections, setShowConnections] = useState(true)
  const [updated, setUpdated] = useState('09:42:18 IST')
  const selected = useMemo(() => cities.find(c => c.name === city) ?? cities[0], [city])
  const { data: modelRunData } = useSWR<ModelRunResponse>('/api/model-runs', async (url: string) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error('Unable to load regional model signals')
    return response.json() as Promise<ModelRunResponse>
  }, { refreshInterval: 30_000 })
  const regionalSignals = useMemo(() => ['precipitation_mm', 'tide_m'].flatMap((targetColumn) => COASTAL_STATES.flatMap((state) => {
    const run = modelRunData?.runs.find((item) => item.stateCode === state.code && item.targetColumn === targetColumn)
    const peak = run?.forecast.length ? run.forecast.reduce((current, point) => point.value > current.value ? point : current) : undefined
    return peak ? [{ stateName: state.name, targetColumn, value: peak.value, date: peak.date }] : []
  }).sort((a, b) => b.value - a.value).slice(0, 2)), [modelRunData?.runs])
  const date = new Date(2026, 5, 14 + day)
  const dateLabel = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const updateTime = () => setUpdated(new Date().toLocaleTimeString('en-IN', { hour12: false, timeZone: 'Asia/Kolkata' }) + ' IST')
  const workspacePages = [
    { label: 'Coastal states', href: '/workspace/coastal-states' },
    { label: 'Dataset library', href: '/workspace/dataset-library' },
    { label: 'JPL positions', href: '/workspace/jpl-positions' },
    { label: 'ST-GNN lab', href: '/workspace/st-gnn-lab' },
    { label: 'Forecasts', href: '/workspace/forecasts' },
    { label: 'Field windows', href: '/workspace/field-windows' },
  ]
  const matchingPages = workspacePages.filter((page) => page.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))
  const nextRange = range === '24H' ? '7D' : range === '7D' ? '30D' : '24H'

  return <main className="dashboard-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <Link href="#overview" className="brand"><div className="brand-mark"><span>ॐ</span><i/></div><div><strong>KALA-CHAKRA</strong><small>COASTAL CLIMATE RESEARCH</small></div></Link>
      <div className="workspace-label">RESEARCH SEQUENCE <span>05</span></div>
      <nav className="side-nav" aria-label="Main navigation">
        <Link className="nav-item selected" href="#overview"><Activity size={16}/> Overview <span className="nav-indicator"/></Link>
        <Link className="nav-item" href="/workspace/coastal-states"><MapPin size={16}/> Coastal states</Link>
        <Link className="nav-item" href="/workspace/dataset-library"><Database size={16}/> Dataset library</Link>
        <Link className="nav-item" href="/workspace/jpl-positions"><Orbit size={16}/> JPL positions</Link>
        <Link className="nav-item" href="/workspace/st-gnn-lab"><FlaskConical size={16}/> ST-GNN lab</Link>
        <Link className="nav-item" href="/workspace/forecasts"><Waves size={16}/> Forecasts</Link>
        <Link className="nav-item" href="/workspace/field-windows"><CalendarDays size={16}/> Field windows</Link>
      </nav>
      <div className="sidebar-bottom">
        <div className="sync-card"><div className="sync-icon"><Satellite size={16}/></div><div><b>WORKSPACE MODE</b><span><i className="live-dot"/> Shared by link</span></div><ChevronDown size={13}/></div>
        <div className="user-profile"><div className="avatar">KC</div><div><b>India coastal study</b><small>Shared research workspace</small></div><Settings2 size={15}/></div>
      </div>
    </aside>
    {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="main-content" id="overview">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={19}/></button><span className="breadcrumb">KALA-CHAKRA <span>/</span> <b>Shared research workspace</b></span><span className="env-tag"><i/> PROTOTYPE</span></div><div className="topbar-right"><div className="clock"><span className="live-dot"/> RESEARCH WORKSPACE <b>SHARED</b></div><button type="button" className="icon-button" title="Search workspace" aria-label="Search workspace" aria-expanded={showSearch} aria-controls="overview-search" onClick={() => setShowSearch((open) => !open)}><Search size={16}/></button><button className="icon-button alert-icon" title="Regional signal watch" aria-label="Regional signal watch" aria-expanded={showNotice} aria-controls="regional-signal-popover" onClick={() => setShowNotice(!showNotice)}><Bell size={16}/><i/></button><div className="top-avatar">KS</div></div></header>
      {showSearch && <section className="notice-pop" id="overview-search" aria-label="Search workspace">
        <div className="notice-pop-heading"><div><b>Search workspace</b><span>Open a research section</span></div><button type="button" onClick={() => setShowSearch(false)} aria-label="Close search">×</button></div>
        <label className="quick-search-field"><Search size={15}/><input type="search" autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search sections…" aria-label="Search dashboard sections"/></label>
        <div className="quick-search-results">{matchingPages.length ? matchingPages.map((page) => <Link key={page.href} href={page.href} onClick={() => setShowSearch(false)}>{page.label}<span>Open section</span></Link>) : <p>No matching dashboard sections.</p>}</div>
      </section>}
      {showNotice && <section className="notice-pop" id="regional-signal-popover" aria-label="Regional model signal watch" aria-live="polite"><div className="notice-pop-heading"><div><b>Regional model watch</b><span>Highest available signal peaks</span></div><button type="button" onClick={() => setShowNotice(false)} aria-label="Dismiss regional signal watch">×</button></div>{regionalSignals.length ? <div className="notice-signal-list">{regionalSignals.map((signal) => <div className="notice-signal" key={`${signal.targetColumn}-${signal.stateName}`}><span>{signal.targetColumn === 'precipitation_mm' ? 'RAINFALL' : 'TIDE'}</span><b>{signal.stateName}</b><small>{signal.value.toFixed(2)} {signal.targetColumn === 'precipitation_mm' ? 'mm/day' : 'm'} · {signal.date}</small></div>)}</div> : <p className="notice-pop-empty">No evaluated coastal rainfall or tide runs are available yet.</p>}<p className="notice-pop-caveat">Model-relative peaks are not official alerts. Flood probability and regional snowfall are not currently modelled.</p><Link href="/workspace/coastal-states" onClick={() => setShowNotice(false)}>Open regional map <span>↗</span></Link></section>}
      <div className="content-wrap">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> INDIAN COASTAL OBSERVATORY <span className="eyebrow-line"/></div><h1>Research <em>overview.</em></h1><p>Connect environmental histories and test the signals behind regional forecasts.</p></div><div className="heading-actions"><button className="outline-button" onClick={updateTime}><RefreshCw size={14}/> Refresh signals</button><button type="button" className="period-button" aria-label={`Change chart range, currently ${range}`} onClick={() => setRange(nextRange)}><CalendarDays size={14}/> {range} <ChevronDown size={13}/></button></div></div>
        {showDataBanner && <div className="data-banner"><div className="banner-icon"><CircleHelp size={15}/></div><span><b>Overview cards are illustrative sample values.</b> Use the research workspace below for NASA POWER observations, live JPL Horizons positions, uploaded histories and evaluated model runs. Forecasts are not official warnings.</span><button onClick={() => setShowDataBanner(false)} aria-label="Dismiss note"><X size={14}/></button></div>}
        <section className="editorial-hero" aria-labelledby="editorial-hero-title">
          <div className="editorial-copy"><span className="editorial-kicker">CELESTIAL OBSERVATORY · FIELD STUDY / 01</span><h2 id="editorial-hero-title">The sky, in <em>motion.</em></h2><p>Trace planetary geometry alongside the coasts and climate signals shaping this research.</p><Link href="/workspace/jpl-positions" className="editorial-link">Explore planetary data <span aria-hidden="true">↗</span></Link></div>
          <div className="editorial-art"><OrbitalHeroArt/><span className="art-caption">SOLAR SYSTEM <i/> ILLUSTRATIVE ORBITS · NOT TO SCALE</span></div>
        </section>
        <div className="overview-jump-grid" aria-label="Research workspace sections">
          <Link href="/workspace/coastal-states"><MapPin size={16}/><span><b>Coastal states</b><small>Browse regions and monitoring stations</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/dataset-library"><Database size={16}/><span><b>Dataset library</b><small>Import and curate observations</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/jpl-positions"><Orbit size={16}/><span><b>JPL positions</b><small>Query live planetary ephemerides</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/st-gnn-lab"><FlaskConical size={16}/><span><b>ST-GNN lab</b><small>Configure and evaluate experiments</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/forecasts"><Waves size={16}/><span><b>Forecasts</b><small>Inspect holdout results and uncertainty</small></span><span aria-hidden="true">↗</span></Link>
          <Link href="/workspace/field-windows"><CalendarDays size={16}/><span><b>Field windows</b><small>Screen model rainfall windows</small></span><span aria-hidden="true">↗</span></Link>
        </div>
        <div className="metrics-grid">
          <Card className="metric-card"><div className="metric-top"><span>MONSOON RAINFALL</span><div className="metric-icon cyan"><CloudRain size={15}/></div></div><div className="metric-number">{selected.rain}<small> mm</small></div><div className="metric-foot"><span className="positive"><ArrowUpRight size={13}/> 12.8%</span><span>vs seasonal avg.</span><Sparkline color="#00e5ed"/></div></Card>
          <Card className="metric-card"><div className="metric-top"><span>COASTAL SEA TEMP.</span><div className="metric-icon blue"><Waves size={15}/></div></div><div className="metric-number">27.4<small> °C</small></div><div className="metric-foot"><span className="negative"><ArrowDownRight size={13}/> 0.6°</span><span>weekly variance</span><Sparkline color="#78adff" values={chartValues.map((v)=>100-v*.65)}/></div></Card>
          <Card className="metric-card"><div className="metric-top"><span>HIGH TIDE WINDOW</span><div className="metric-icon gold"><Moon size={15}/></div></div><div className="metric-number">18:42<small> IST</small></div><div className="metric-foot"><span className="gold-copy"><ArrowUpRight size={13}/> {selected.tide} m</span><span>predicted peak</span><Sparkline color="#f5a623" values={chartValues.map((v,i)=>Math.max(9,v*.7+Math.sin(i)*8))}/></div></Card>
          <Card className="metric-card"><div className="metric-top"><span>ATMOSPHERIC HUMIDITY</span><div className="metric-icon violet"><Wind size={15}/></div></div><div className="metric-number">{selected.humidity}<small> %</small></div><div className="metric-foot"><span className="positive"><ArrowUpRight size={13}/> 4.2%</span><span>moisture index</span><Sparkline color="#c39bff" values={chartValues.map((v,i)=>Math.min(90,v*.7+Math.cos(i)*18))}/></div></Card>
        </div>
        <div className="hero-grid">
          <Card className="astrolabe-card" ><div className="card-header"><div><SectionLabel><span className="label-gold"/> CELESTIAL MECHANICS</SectionLabel><h2>Navagraha <span>astrolabe</span></h2></div><Link className="tiny-menu" href="/workspace/jpl-positions" aria-label="Open live JPL positions"><Layers3 size={15}/></Link></div><Astrolabe day={day}/><div className="alignment-row"><span>LUNAR PHASE</span><b><span className="phase-icon">◐</span> Waxing crescent</b><span className="alignment-pill">+0.82 ALIGNMENT</span></div><div className="scrubber-label"><span>JUN 14</span><b>{dateLabel}</b><span>JUL 14</span></div><input aria-label="Scrub celestial timeline" type="range" min="0" max="30" value={day} onChange={e => setDay(Number(e.target.value))} className="timeline"/><div className="time-caption"><span>PAST</span><span>30-DAY CELESTIAL TIMELINE</span><span>FUTURE</span></div></Card>
          <Card className="map-card" id="network"><div className="card-header map-header"><div><SectionLabel><span className="label-cyan"/> SPATIO-TEMPORAL GRAPH</SectionLabel><h2>Moisture <span>in motion</span></h2><p>Coastal-to-inland influence · Karnataka, IN</p></div><button type="button" className="map-layer" aria-pressed={showConnections} onClick={() => setShowConnections((visible) => !visible)}><Crosshair size={14}/> {showConnections ? 'Network view' : 'Stations only'} <ChevronDown size={12}/></button></div><div className="map-content"><KarnatakaMap active={city} onSelect={setCity} showConnections={showConnections} onReset={() => setCity('Mangaluru')}/></div><div className="map-footer"><div className="selected-place"><div className="place-pin"><Crosshair size={14}/></div><div><b>{selected.name} <span>· {selected.district}</span></b><small>{selected.lat} &nbsp; / &nbsp; {selected.lon}</small></div></div><div className="map-stat"><small>RAINFALL</small><b>{selected.rain} <i>mm</i></b></div><div className="map-stat"><small>NODE SIGNAL</small><b className="signal-good"><i/> 0.94</b></div></div></Card>
        </div>
        <div className="bottom-grid" id="forecast">
          <Card className="chart-card"><div className="chart-heading"><div><SectionLabel><span className="label-cyan"/> COASTAL TELEMETRY</SectionLabel><h2>Tide &amp; monsoon <span>resonance</span></h2></div><div className="range-switch" role="group" aria-label="Chart time range">{['24H','7D','30D'].map(item => <button key={item} onClick={() => setRange(item)} className={range === item ? 'active-range' : ''}>{item}</button>)}</div></div><div className="chart-legend"><span><i className="legend-cyan"/> Precipitation <b>184 mm</b></span><span><i className="legend-gold dashed"/> Lunar tide model <b>2.4 m</b></span><span className="chart-scale">{range === '24H' ? '6 HOUR INTERVALS' : range === '30D' ? 'WEEKLY INTERVALS' : 'DAILY INTERVALS'}</span></div><div className="chart-wrap"><div className="chart-y-labels"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><WaveChart active={range === '24H' ? 1 : range === '30D' ? 3 : 0}/><div className="chart-x-labels"><span>JUN 14</span><span>JUN 17</span><span>JUN 20</span><span>JUN 23</span><span>JUN 27</span><span>JUN 30</span></div></div><div className="chart-note"><span className="live-dot"/> Correlation window detected <b>+12 days</b><span className="note-detail">Lunar perigee → coastal precipitation response</span></div></Card>
          <Card className="muhurta-card" id="muhurta"><div className="muhurta-top"><div><SectionLabel><span className="label-gold"/> AGRICULTURAL INTELLIGENCE</SectionLabel><h2>Field <em>almanac</em></h2></div><div className="muhurta-seal"><span>शुभ</span></div></div><p className="muhurta-intro">Model-suggested sowing windows<br/>for the coming monsoon.</p><div className="crop-select"><div><span className="crop-symbol">✳</span><div><small>CROP &amp; LOCATION</small><b>Paddy · {selected.name}</b></div></div><ChevronDown size={14}/></div><div className="window-card"><div className="window-head"><span>PRIMARY WINDOW</span><span className="window-status"><i/> FAVORABLE</span></div><div className="window-dates">18 <small>—</small> 24 <span>JUN</span></div><div className="window-progress"><span/></div><div className="confidence-row"><span>AI ALIGNMENT SCORE <b>92%</b></span><span className="confidence-stars">✦ ✦ ✦ ✦</span></div></div><div className="muhurta-footer"><span><Droplets size={13}/> Soil moisture <b>Optimal</b></span><span><Sun size={13}/> Rain onset <b>Jun 16</b></span></div></Card>
        </div>
        <div className="alert-strip"><div className="alert-badge"><ShieldAlert size={16}/></div><div className="alert-text"><b>{regionalSignals.length ? `Highest model signal · ${regionalSignals[0].stateName}` : 'Regional model watch'}</b><span>{regionalSignals.length ? `${regionalSignals[0].targetColumn === 'precipitation_mm' ? 'Rainfall' : 'Tide'} peak ${regionalSignals[0].value.toFixed(2)} ${regionalSignals[0].targetColumn === 'precipitation_mm' ? 'mm/day' : 'm'} · relative model output only, not an official alert.` : 'No evaluated regional rainfall or tide runs are available yet.'}</span></div><span className="risk-tag">MODEL WATCH</span><button className="arrow-link" onClick={() => setShowNotice(!showNotice)} aria-label="View regional signal details">↗</button></div>
        <footer className="footer"><span><Radio size={13}/> REGIONAL TELEMETRY <i/> {updated}</span><span>KALA-CHAKRA <b>·</b> SHARED RESEARCH <b>·</b> Indian coastal states</span><button type="button" aria-expanded={showMethodology} aria-controls="overview-methodology" onClick={() => setShowMethodology((open) => !open)}><CircleHelp size={13}/> Data methodology</button></footer>
        {showMethodology && <section className="data-banner" id="overview-methodology" role="status"><div className="banner-icon"><CircleHelp size={15}/></div><span><b>Data methodology.</b> Overview cards are illustrative. Use the dataset library and ST-GNN lab for uploaded observations, chronological holdout scores, and reproducible runs.</span><button type="button" onClick={() => setShowMethodology(false)} aria-label="Close data methodology"><X size={14}/></button></section>}
      </div>
    </div>
  </main>
}
