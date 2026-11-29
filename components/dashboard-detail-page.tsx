'use client'

import { useState } from 'react'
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
  return <main className="dashboard-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <a href="/" className="brand"><div className="brand-mark"><span>ॐ</span><i/></div><div><strong>KALA-CHAKRA</strong><small>COASTAL CLIMATE RESEARCH</small></div></a>
      <div className="workspace-label">RESEARCH SEQUENCE <span>05</span></div>
      <nav className="side-nav" aria-label="Main navigation">
        {pages.map(({ label, href, icon: Icon, section: pageSection }) => <a key={href} className={`nav-item ${pageSection === section ? 'selected' : ''}`} href={href} aria-current={pageSection === section ? 'page' : undefined}><Icon size={16}/>{label}{pageSection === section && <span className="nav-indicator"/>}</a>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sync-card"><div className="sync-icon"><Satellite size={16}/></div><div><b>WORKSPACE MODE</b><span><i className="live-dot"/> Shared by link</span></div><ChevronDown size={13}/></div>
        <div className="user-profile"><div className="avatar">KC</div><div><b>India coastal study</b><small>Shared research workspace</small></div><Settings2 size={15}/></div>
      </div>
    </aside>
    {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="main-content">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={19}/></button><span className="breadcrumb">KALA-CHAKRA <span>/</span> <b>{title}</b></span><span className="env-tag"><i/> PROTOTYPE</span></div><div className="topbar-right"><div className="clock"><span className="live-dot"/> RESEARCH WORKSPACE <b>SHARED</b></div><button className="icon-button" title="Search" aria-label="Search"><Search size={16}/></button><button className="icon-button alert-icon" title="Notifications" aria-label="Notifications"><Bell size={16}/><i/></button><div className="top-avatar">KS</div></div></header>
      <div className="content-wrap detail-content-wrap">
        <div className="page-heading detail-page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> {eyebrow} <span className="eyebrow-line"/></div><h1>{title}</h1><p>{description}</p></div><a className="outline-button" href="/">← Back to overview</a></div>
        <KalaWorkspace section={section}/>
      </div>
    </div>
  </main>
}
