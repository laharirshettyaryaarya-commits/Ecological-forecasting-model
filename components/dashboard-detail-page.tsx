'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { Activity, Bell, CalendarDays, ChevronDown, Database, FlaskConical, MapPin, Menu, Orbit, Satellite, Search, Settings2, Waves, X } from 'lucide-react'
import KalaWorkspace, { type WorkspaceSection } from '@/components/kala-workspace'
import { COASTAL_STATES, INDIAN_REGIONS } from '@/lib/kala/regions'

type ModelRunSignal = { stateCode: string; targetColumn: string; forecast: Array<{ date: string; value: number }> }
type ModelRunResponse = { runs: ModelRunSignal[] }

const pages: Array<{ label: string; href: string; icon: typeof Activity; section?: WorkspaceSection }> = [
  { label: 'Overview', href: '/', icon: Activity },
  { label: 'Regional coverage', href: '/workspace/coastal-states', icon: MapPin, section: 'regions' },
  { label: 'Dataset library', href: '/workspace/dataset-library', icon: Database, section: 'data' },
  { label: 'JPL positions', href: '/workspace/jpl-positions', icon: Orbit, section: 'ephemeris' },
  { label: 'ST-GNN lab', href: '/workspace/st-gnn-lab', icon: FlaskConical, section: 'pipeline' },
  { label: 'Forecasts', href: '/workspace/forecasts', icon: Waves, section: 'forecasts' },
  { label: 'Field windows', href: '/workspace/field-windows', icon: CalendarDays, section: 'field-windows' },
]

export default function DashboardDetailPage({ section, title, eyebrow, description }: { section: WorkspaceSection; title: string; eyebrow: string; description: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openPanel, setOpenPanel] = useState<'search' | 'notifications' | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const matchingPages = pages.filter((page) => page.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))
  const { data: modelRunData } = useSWR<ModelRunResponse>('/api/model-runs', async (url: string) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error('Unable to load regional model signals')
    return response.json() as Promise<ModelRunResponse>
  }, { refreshInterval: 30_000 })
  const regionalSignals = useMemo(() => ['precipitation_mm', 'tide_m'].flatMap((targetColumn) => {
    const signals = (targetColumn === 'tide_m' ? COASTAL_STATES : INDIAN_REGIONS).flatMap((state) => {
      const run = modelRunData?.runs.find((item) => item.stateCode === state.code && item.targetColumn === targetColumn)
      const peak = run?.forecast.length ? run.forecast.reduce((current, point) => point.value > current.value ? point : current) : undefined
      return peak ? [{ stateName: state.name, targetColumn, value: peak.value, date: peak.date }] : []
    }).sort((a, b) => b.value - a.value).slice(0, 2)
    return signals
  }), [modelRunData?.runs])
  return <main className="dashboard-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <Link href="/" className="brand" onClick={() => setMenuOpen(false)}><div className="brand-mark"><span>EF</span><i/></div><div><strong>ECOLOGICAL FORECASTING</strong><small>RESEARCH WORKSPACE</small></div></Link>
      <div className="workspace-label">RESEARCH SEQUENCE <span>05</span></div>
      <nav className="side-nav" aria-label="Main navigation">
        {pages.map(({ label, href, icon: Icon, section: pageSection }) => <Link key={href} className={`nav-item ${pageSection === section ? 'selected' : ''}`} href={href} aria-current={pageSection === section ? 'page' : undefined} onClick={() => setMenuOpen(false)}><Icon size={16}/>{label}{pageSection === section && <span className="nav-indicator"/>}</Link>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sync-card"><div className="sync-icon"><Satellite size={16}/></div><div><b>WORKSPACE MODE</b><span><i className="live-dot"/> Shared by link</span></div><ChevronDown size={13}/></div>
        <div className="user-profile"><div className="avatar">EF</div><div><b>India coastal study</b><small>Shared research workspace</small></div><Settings2 size={15}/></div>
      </div>
    </aside>
    {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="main-content">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={19}/></button><span className="breadcrumb">ECOLOGICAL FORECASTING <span>/</span> <b>{title}</b></span><span className="env-tag"><i/> PROTOTYPE</span></div><div className="topbar-right"><div className="clock"><span className="live-dot"/> RESEARCH WORKSPACE <b>SHARED</b></div><button className="icon-button" title="Search" aria-label="Search" aria-expanded={openPanel === 'search'} aria-controls="workspace-quick-search" onClick={() => setOpenPanel(openPanel === 'search' ? null : 'search')}><Search size={16}/></button><button className="icon-button alert-icon" title="Notifications" aria-label="Notifications" aria-expanded={openPanel === 'notifications'} aria-controls="workspace-notifications" onClick={() => setOpenPanel(openPanel === 'notifications' ? null : 'notifications')}><Bell size={16}/><i/></button><div className="top-avatar">KS</div></div></header>
      {openPanel === 'search' && <section className="header-popover" id="workspace-quick-search" aria-label="Quick search">
        <div className="header-popover-heading"><div><b>Search workspace</b><span>Jump to a dashboard section</span></div><button type="button" aria-label="Close search" onClick={() => setOpenPanel(null)}><X size={15}/></button></div>
        <label className="quick-search-field"><Search size={15}/><input type="search" autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search sections…" aria-label="Search dashboard sections"/></label>
        <div className="quick-search-results">{matchingPages.length ? matchingPages.map((page) => <Link key={page.href} href={page.href} onClick={() => setOpenPanel(null)}>{page.label}<span>Open section</span></Link>) : <p>No matching dashboard sections.</p>}</div>
      </section>}
      {openPanel === 'notifications' && <section className="header-popover" id="workspace-notifications" aria-label="Workspace notifications">
        <div className="header-popover-heading"><div><b>Workspace updates</b><span>Shared research status</span></div><button type="button" aria-label="Close notifications" onClick={() => setOpenPanel(null)}><X size={15}/></button></div>
        <section className="notification-watch" aria-label="Highest regional model signals" aria-live="polite">
          <span className="notification-watch-label">HIGHEST AVAILABLE SIGNALS · MODEL-RELATIVE</span>
          {regionalSignals.length ? regionalSignals.map((signal) => <div className="notification-signal" key={`${signal.targetColumn}-${signal.stateName}`}><span>{signal.targetColumn === 'precipitation_mm' ? 'RAINFALL' : 'TIDE'}</span><b>{signal.stateName}</b><small>{signal.value.toFixed(2)} {signal.targetColumn === 'precipitation_mm' ? 'mm/day' : 'm'} · {signal.date}</small></div>) : <p className="notification-empty">No evaluated coastal rainfall or tide runs are available yet.</p>}
          <p className="notification-watch-caveat">Relative peaks are not official alerts. Flood probability and regional snowfall are not currently modelled.</p>
        </section>
        <Link className="notification-link" href="/workspace/coastal-states" onClick={() => setOpenPanel(null)}>Open the regional signal map <span>→</span></Link>
      </section>}
      <div className="content-wrap detail-content-wrap">
        <div className="page-heading detail-page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> {eyebrow} <span className="eyebrow-line"/></div><h1>{title}</h1><p>{description}</p></div><Link className="outline-button" href="/">← Back to overview</Link></div>
        <KalaWorkspace section={section}/>
      </div>
    </div>
  </main>
}
