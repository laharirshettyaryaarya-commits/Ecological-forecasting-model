'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Activity, Bell, CalendarDays, ChevronDown, Database, FlaskConical, MapPin, Menu, Orbit, Satellite, Search, Settings2, Waves, X } from 'lucide-react'
import KalaWorkspace, { type WorkspaceSection } from '@/components/kala-workspace'

const pages: Array<{ label: string; href: string; icon: typeof Activity; section?: WorkspaceSection }> = [
  { label: 'Overview', href: '/', icon: Activity },
  { label: 'Coastal states', href: '/workspace/coastal-states', icon: MapPin, section: 'regions' },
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
  return <main className="dashboard-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <Link href="/" className="brand" onClick={() => setMenuOpen(false)}><div className="brand-mark"><span>ॐ</span><i/></div><div><strong>KALA-CHAKRA</strong><small>COASTAL CLIMATE RESEARCH</small></div></Link>
      <div className="workspace-label">RESEARCH SEQUENCE <span>05</span></div>
      <nav className="side-nav" aria-label="Main navigation">
        {pages.map(({ label, href, icon: Icon, section: pageSection }) => <Link key={href} className={`nav-item ${pageSection === section ? 'selected' : ''}`} href={href} aria-current={pageSection === section ? 'page' : undefined} onClick={() => setMenuOpen(false)}><Icon size={16}/>{label}{pageSection === section && <span className="nav-indicator"/>}</Link>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sync-card"><div className="sync-icon"><Satellite size={16}/></div><div><b>WORKSPACE MODE</b><span><i className="live-dot"/> Shared by link</span></div><ChevronDown size={13}/></div>
        <div className="user-profile"><div className="avatar">KC</div><div><b>India coastal study</b><small>Shared research workspace</small></div><Settings2 size={15}/></div>
      </div>
    </aside>
    {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="main-content">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={19}/></button><span className="breadcrumb">KALA-CHAKRA <span>/</span> <b>{title}</b></span><span className="env-tag"><i/> PROTOTYPE</span></div><div className="topbar-right"><div className="clock"><span className="live-dot"/> RESEARCH WORKSPACE <b>SHARED</b></div><button className="icon-button" title="Search" aria-label="Search" aria-expanded={openPanel === 'search'} aria-controls="workspace-quick-search" onClick={() => setOpenPanel(openPanel === 'search' ? null : 'search')}><Search size={16}/></button><button className="icon-button alert-icon" title="Notifications" aria-label="Notifications" aria-expanded={openPanel === 'notifications'} aria-controls="workspace-notifications" onClick={() => setOpenPanel(openPanel === 'notifications' ? null : 'notifications')}><Bell size={16}/><i/></button><div className="top-avatar">KS</div></div></header>
      {openPanel === 'search' && <section className="header-popover" id="workspace-quick-search" aria-label="Quick search">
        <div className="header-popover-heading"><div><b>Search workspace</b><span>Jump to a dashboard section</span></div><button type="button" aria-label="Close search" onClick={() => setOpenPanel(null)}><X size={15}/></button></div>
        <label className="quick-search-field"><Search size={15}/><input type="search" autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search sections…" aria-label="Search dashboard sections"/></label>
        <div className="quick-search-results">{matchingPages.length ? matchingPages.map((page) => <Link key={page.href} href={page.href} onClick={() => setOpenPanel(null)}>{page.label}<span>Open section</span></Link>) : <p>No matching dashboard sections.</p>}</div>
      </section>}
      {openPanel === 'notifications' && <section className="header-popover" id="workspace-notifications" aria-label="Workspace notifications">
        <div className="header-popover-heading"><div><b>Workspace updates</b><span>Shared research status</span></div><button type="button" aria-label="Close notifications" onClick={() => setOpenPanel(null)}><X size={15}/></button></div>
        <p className="notification-empty">No new alerts. Imports and completed model runs will appear in the workspace panels.</p>
        <Link className="notification-link" href="/workspace/st-gnn-lab" onClick={() => setOpenPanel(null)}>Open the experiment lab <span>→</span></Link>
      </section>}
      <div className="content-wrap detail-content-wrap">
        <div className="page-heading detail-page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> {eyebrow} <span className="eyebrow-line"/></div><h1>{title}</h1><p>{description}</p></div><Link className="outline-button" href="/">← Back to overview</Link></div>
        <KalaWorkspace section={section}/>
      </div>
    </div>
  </main>
}
