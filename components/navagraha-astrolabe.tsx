'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { CircleHelp, Orbit, RefreshCw } from 'lucide-react'

type Body = { name: string; longitudeDeg: number; dailyMotionDeg?: number | null; derived?: boolean }
type Ephemeris = { date: string; source: string; planets: Body[]; lunarNodes: Body[]; lunarPhase: { phase: string; illuminationPct: number } | null }

const bodyNotes: Record<string, { sanskrit: string; title: string; lens: string; color: string }> = {
  Sun: { sanskrit: 'Surya · सूर्य', title: 'Light & vitality', lens: 'In Jyotisha, Surya is associated with vitality, clarity, and authority. A cultural-symbolic lens, not a measured forecast input.', color: '#ffbe55' },
  Moon: { sanskrit: 'Chandra · चन्द्र', title: 'Mind & rhythms', lens: 'Chandra is linked with the mind, nurture, and recurring time cycles. Its observed phases are calculated from the live Sun–Moon geometry.', color: '#b9d5ff' },
  Mercury: { sanskrit: 'Budha · बुध', title: 'Learning & exchange', lens: 'Budha is traditionally associated with learning, communication, and discernment.', color: '#70e0c2' },
  Venus: { sanskrit: 'Shukra · शुक्र', title: 'Beauty & balance', lens: 'Shukra is associated with beauty, harmony, and the arts in Jyotisha traditions.', color: '#f09cce' },
  Mars: { sanskrit: 'Mangala · मङ्गल', title: 'Energy & courage', lens: 'Mangala is associated with action, energy, and courage in Jyotisha traditions.', color: '#ff806c' },
  Jupiter: { sanskrit: 'Guru · गुरु', title: 'Wisdom & growth', lens: 'Guru or Brihaspati is associated with wisdom, learning, and expansion.', color: '#e7bd70' },
  Saturn: { sanskrit: 'Shani · शनि', title: 'Time & discipline', lens: 'Shani is associated with time, discipline, and responsibility.', color: '#a8a0ed' },
  'Rahu (mean ascending lunar node)': { sanskrit: 'Rahu · राहु', title: 'Ascending lunar node', lens: 'Rahu is represented astronomically by the ascending lunar node: a calculated point where the Moon crosses the ecliptic northward.', color: '#5bd6e1' },
  'Ketu (opposite node)': { sanskrit: 'Ketu · केतु', title: 'Descending lunar node', lens: 'Ketu is represented astronomically by the opposite, descending lunar node. Both nodes are derived points, not physical planets.', color: '#cb9af3' },
}
const colors = ['#ffbe55', '#b9d5ff', '#70e0c2', '#f09cce', '#ff806c', '#e7bd70', '#a8a0ed', '#5bd6e1', '#cb9af3']

async function fetchEphemeris(url: string): Promise<Ephemeris> {
  const response = await fetch(url, { cache: 'no-store' })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error ?? 'Planet positions could not be loaded.')
  return payload as Ephemeris
}

function utcDate(offset: number) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

export default function NavagrahaAstrolabe({ region }: { region: string }) {
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState('Moon')
  const date = useMemo(() => utcDate(offset), [offset])
  const { data, error, isLoading, isValidating, mutate } = useSWR(`/api/ephemeris?date=${date}`, fetchEphemeris, { refreshInterval: 6 * 60 * 60 * 1000, revalidateOnFocus: true })
  const bodies: Body[] = [...(data?.planets.filter((body) => !['Uranus', 'Neptune'].includes(body.name)) ?? []), ...(data?.lunarNodes ?? [])]
  const selectedBody = bodies.find((body) => body.name === selected) ?? bodies[0]
  const note = bodyNotes[selectedBody?.name ?? 'Moon'] ?? bodyNotes.Moon

  return <section className="navagraha-live" aria-label="Live Navagraha astrolabe">
    <div className="navagraha-head"><div><span className="navagraha-eyebrow"><Orbit size={12}/> NASA JPL POSITIONS · NAVA GRAHA</span><h3>Sky positions, <em>traditionally understood.</em></h3><p>Geocentric sky coordinates · <b>{region}</b> regional context</p></div><button type="button" className="navagraha-refresh" onClick={() => void mutate()} aria-label="Refresh Navagraha positions" disabled={isValidating}><RefreshCw size={14} className={isValidating ? 'spin' : undefined}/></button></div>
    <div className="navagraha-chart-row">
      <div className="navagraha-wheel-wrap">
        {isLoading ? <div className="navagraha-wheel-state" role="status">Fetching today&apos;s positions from NASA JPL…</div> : error ? <div className="navagraha-wheel-state navagraha-error" role="alert">{error.message}<button onClick={() => void mutate()} type="button">Retry</button></div> : <svg className="navagraha-wheel" viewBox="0 0 240 240" role="group" aria-label={`Interactive Navagraha positions for ${date}; select a graha marker for its traditional context`}>
          <defs><radialGradient id="navagraha-glow"><stop stopColor="#f4bd67" stopOpacity=".17"/><stop offset="1" stopColor="#f4bd67" stopOpacity="0"/></radialGradient></defs>
          <circle cx="120" cy="120" r="112" fill="url(#navagraha-glow)"/><circle cx="120" cy="120" r="103" fill="none" stroke="#d8b777" strokeOpacity=".3"/><circle cx="120" cy="120" r="80" fill="none" stroke="#7bd7de" strokeOpacity=".28" strokeDasharray="2 5"/><circle cx="120" cy="120" r="52" fill="none" stroke="#d8b777" strokeOpacity=".23"/>
          {Array.from({ length: 36 }, (_, index) => <line key={index} x1="120" y1="12" x2="120" y2={index % 3 === 0 ? 23 : 17} stroke="#d8b777" strokeOpacity={index % 3 === 0 ? '.65' : '.28'} transform={`rotate(${index * 10} 120 120)`}/>)}
          {['0° origin', '90°', '180°', '270°'].map((label, index) => <text key={label} x={120 + Math.sin(index * Math.PI / 2) * 91} y={124 - Math.cos(index * Math.PI / 2) * 91} textAnchor="middle" fill="#9d9aa0" fontSize="6">{label}</text>)}
          {bodies.map((body, index) => { const angle = (body.longitudeDeg - 90) * Math.PI / 180; const x = 120 + Math.cos(angle) * (body.name.includes('node') || body.name.includes('opposite') ? 81 : 63); const y = 120 + Math.sin(angle) * (body.name.includes('node') || body.name.includes('opposite') ? 81 : 63); const active = body.name === selected; const color = bodyNotes[body.name]?.color ?? colors[index % colors.length]; return <g key={body.name} role="button" tabIndex={0} aria-label={`${bodyNotes[body.name]?.sanskrit ?? body.name}, ${body.longitudeDeg.toFixed(1)} degrees longitude`} aria-pressed={active} onClick={() => setSelected(body.name)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected(body.name) } }} className="navagraha-marker"><circle cx={x} cy={y} r={active ? 11 : 8} fill={color} fillOpacity={active ? '.3' : '.13'} stroke={color} strokeOpacity=".9"/><circle cx={x} cy={y} r="3" fill={color}/><text x={x} y={y + 2.1} textAnchor="middle" fill="#10131b" fontSize="5" fontWeight="700">{body.name === 'Rahu (mean ascending lunar node)' ? 'Ra' : body.name === 'Ketu (opposite node)' ? 'Ke' : body.name === 'Mercury' ? 'Me' : body.name === 'Jupiter' ? 'Ju' : body.name === 'Saturn' ? 'Sa' : body.name.slice(0, 2)}</text></g> })}
          <circle cx="120" cy="120" r="27" fill="#10131d" stroke="#dfb762" strokeOpacity=".55"/><text x="120" y="118" textAnchor="middle" fill="#f1c66f" fontSize="13">नवग्रह</text><text x="120" y="130" textAnchor="middle" fill="#93909a" fontSize="5.5" letterSpacing="1">NAVA GRAHA</text>
        </svg>}
      </div>
      <article className="navagraha-detail" aria-live="polite"><span className="navagraha-sanskrit" style={{ color: note.color }}>{note.sanskrit}</span><h4>{note.title}</h4><p>{note.lens}</p>{selectedBody && <div className="navagraha-reading"><span>LIVE LONGITUDE</span><b>{selectedBody.longitudeDeg.toFixed(2)}°</b><small>{selectedBody.dailyMotionDeg == null ? 'Derived node · mean calculation' : `${selectedBody.dailyMotionDeg >= 0 ? '+' : ''}${selectedBody.dailyMotionDeg.toFixed(3)}° / day · ${selectedBody.dailyMotionDeg < -0.01 ? 'apparent retrograde' : 'apparent direct'}`}</small></div>}<div className="navagraha-lunar"><span>LUNAR PHASE</span><b>{data?.lunarPhase?.phase ?? 'Awaiting positions'}</b>{data?.lunarPhase && <small>{data.lunarPhase.illuminationPct.toFixed(1)}% illuminated</small>}</div></article>
    </div>
    {data && <div className="navagraha-planet-list" aria-label="Select a graha">{bodies.map((body, index) => <button type="button" key={body.name} aria-pressed={selected === body.name} onClick={() => setSelected(body.name)} style={{ '--graha-color': bodyNotes[body.name]?.color ?? colors[index % colors.length] } as React.CSSProperties}><i/>{bodyNotes[body.name]?.sanskrit.split(' · ')[0] ?? body.name}<b>{body.longitudeDeg.toFixed(0)}°</b></button>)}</div>}
    <div className="navagraha-timeline"><label htmlFor="graha-date-offset"><span>DATE SCRUBBER</span><b>{date} UTC</b><small>{offset === 0 ? 'Today' : `${Math.abs(offset)} days ${offset > 0 ? 'ahead' : 'prior'}`}</small></label><input id="graha-date-offset" type="range" min="-30" max="30" value={offset} onChange={(event) => setOffset(Number(event.target.value))} aria-label="Scrub date from 30 days before to 30 days after today"/><span className="navagraha-timeline-ends"><span>−30 days</span><span>Today</span><span>+30 days</span></span></div>
    <p className="navagraha-note"><CircleHelp size={12}/> Positions are live NASA JPL geocentric ecliptic longitudes, not a regional sidereal pañcāṅga. Graha meanings summarize Jyotisha traditions; they are cultural context, not Puranic quotations or weather predictors.</p>
  </section>
}
