'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { ArrowUpRight, CircleHelp, Moon, Orbit, RefreshCw, Waves } from 'lucide-react'

type Planet = { name: string; longitudeDeg: number; dailyMotionDeg: number | null }
type SkyResponse = { date: string; source: string; planets: Planet[]; lunarPhase: { phase: string; illuminationPct: number; elongationDeg: number } | null }
type TideRun = { regionName: string; stateCode: string; targetColumn: string; forecast: Array<{ date: string; value: number }> }

async function fetchSky(url: string): Promise<SkyResponse> {
  const response = await fetch(url, { cache: 'no-store' })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error ?? 'Unable to load current planetary positions.')
  return payload as SkyResponse
}

const planetColors = ['#43d9e8', '#a78bfa', '#f5b84c', '#f472b6', '#fb7185', '#38bdf8', '#c084fc', '#2dd4bf', '#818cf8']

export default function CelestialTideOverview({ runs }: { runs: TideRun[] }) {
  const date = new Date().toISOString().slice(0, 10)
  const { data, error, isLoading, mutate } = useSWR(`/api/ephemeris?date=${date}`, fetchSky, {
    refreshInterval: 6 * 60 * 60 * 1000,
    revalidateOnFocus: true,
  })
  const tideRun = runs
    .filter((run) => run.targetColumn === 'tide_m' && run.forecast.length)
    .sort((a, b) => b.forecast[0].date.localeCompare(a.forecast[0].date))[0]
  const tidePoint = tideRun?.forecast[0]

  return <section className="sky-tide-overview" aria-labelledby="sky-tide-heading">
    <div className="sky-overview-heading">
      <div><span className="sky-overview-kicker"><i/> LIVE CONTEXT · NASA JPL + REGIONAL MODEL</span><h2 id="sky-tide-heading">Sky &amp; sea <em>right now</em></h2><p>Current geocentric positions, lunar illumination, and the latest available regional tide-model output.</p></div>
      <div className="sky-overview-actions"><span className="sky-date">{data?.date ?? date} · UTC</span><button type="button" onClick={() => void mutate()} aria-label="Refresh planetary positions"><RefreshCw size={14}/></button></div>
    </div>
    <div className="sky-summary-grid">
      <article className="sky-summary-card lunar-summary"><div className="sky-card-kicker"><Moon size={14}/> LUNAR PHASE</div>{isLoading ? <strong className="sky-summary-loading">Calculating…</strong> : error ? <><strong>Phase unavailable</strong><small>JPL Horizons could not be reached.</small></> : <><strong>{data?.lunarPhase?.phase ?? 'Unavailable'}</strong><div className="lunar-progress"><span style={{ width: `${data?.lunarPhase?.illuminationPct ?? 0}%` }}/></div><small>{data?.lunarPhase?.illuminationPct.toFixed(1)}% illuminated · {data?.lunarPhase?.elongationDeg.toFixed(1)}° Sun–Moon separation</small></>}</article>
      <article className="sky-summary-card tide-summary"><div className="sky-card-kicker"><Waves size={14}/> OCEAN TIDE · MODEL OUTPUT</div>{tidePoint ? <><strong>{tidePoint.value.toFixed(2)} <small>m</small></strong><small>{tideRun?.regionName} · {tidePoint.date}</small><span className="sky-data-status">LATEST SAVED FORECAST</span></> : <><strong>Awaiting observations</strong><small>No validated tide forecast is saved yet.</small><span className="sky-data-status sky-data-missing">NO MODEL RUN</span></>}<Link href="/workspace/coastal-states">Regional tide map <ArrowUpRight size={12}/></Link></article>
    </div>
    <div className="planet-transit-heading"><div><span className="sky-card-kicker"><Orbit size={14}/> CURRENT PLANETARY TRANSITS</span><small>J2000 ecliptic longitude · one-day apparent motion</small></div><Link href="/workspace/jpl-positions">Full ephemeris <ArrowUpRight size={12}/></Link></div>
    {isLoading && <div className="planet-transit-state" role="status">Requesting today&apos;s planetary vectors from NASA JPL Horizons…</div>}
    {error && <div className="planet-transit-state planet-transit-error" role="alert">{error.message} <button type="button" onClick={() => void mutate()}>Retry</button></div>}
    {data && <div className="planet-transit-grid" aria-label="Current planetary transit positions">{data.planets.map((planet, index) => <article className="planet-transit-card" key={planet.name} style={{ borderTopColor: planetColors[index % planetColors.length] }}><span className="planet-transit-symbol" style={{ color: planetColors[index % planetColors.length] }}>{planet.name === 'Sun' ? '☉' : planet.name === 'Moon' ? '☾' : planet.name.slice(0, 1)}</span><div><b>{planet.name}</b><strong>{planet.longitudeDeg.toFixed(2)}°</strong><small>{planet.dailyMotionDeg === null ? 'motion n/a' : `${planet.dailyMotionDeg >= 0 ? '+' : ''}${planet.dailyMotionDeg.toFixed(3)}° / day`} {planet.dailyMotionDeg !== null && planet.dailyMotionDeg < -0.01 ? '· retrograde' : ''}</small></div></article>)}</div>}
    <p className="sky-overview-note"><CircleHelp size={13}/> Planet positions and lunar phase are astronomical context, not validated climate or hazard predictors. Tide values appear only when a regional model run exists; use official marine advisories for safety decisions.</p>
  </section>
}
