'use client'

import Image from 'next/image'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { Area, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ArrowDownToLine, Atom, CalendarDays, Check, ChevronDown, CircleHelp, CloudDownload, Database, FileText, FlaskConical, Globe2, LoaderCircle, MapPin, Network, Orbit, Play, RefreshCw, Satellite, Trash2, Upload, Waves } from 'lucide-react'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { INDIAN_REGIONS, isCoastalStation, type IndianRegion } from '@/lib/kala/regions'
import IndiaRiskExplorer from '@/components/india-risk-explorer'
import HourlyWeatherForecast from '@/components/hourly-weather-forecast'

type Dataset = {
  id: string
  name: string
  category: string
  stateCode: string
  regionName: string
  sizeBytes: number
  rowCount: number
  columns: string[]
  dateStart: string
  dateEnd: string
  createdAt: string
}

type ForecastPoint = { date: string; value: number; lower: number; upper: number }
type ModelRun = {
  id: string
  stateCode: string
  regionName: string
  targetColumn: string
  metrics: { mae: number; rmse: number; mse: number; r2: number; nse: number; correlation: number; holdoutSamples: number; testStart: string; testEnd: string; trainingSamples: number; stations: number; graphEdges: number; targetMean: number }
  ablation: { available: boolean; reason?: string; baselineRmse?: number; celestialRmse?: number; improvementPct?: number; betterWithCelestial?: boolean; celestialFeatureCount?: number }
  forecast: ForecastPoint[]
  modelConfig: { architecture: string; forecastDrivers: string; includeCelestial: boolean; dataFrequency: string; celestialFeatures?: string[] }
  dataEnd?: string
  featureNames?: string[]
  sourceDatasets?: string[]
  createdAt?: string
}

type EphemerisResponse = {
  date: string
  reference: string
  source: string
  planets: Array<{ name: string; longitudeDeg: number; latitudeDeg: number; distanceAu: number; rightAscensionDeg: number; declinationDeg: number; dailyMotionDeg: number | null }>
  lunarNodes: Array<{ name: string; longitudeDeg: number; derived: boolean }>
  lunarPhase: { phase: string; elongationDeg: number; illuminationPct: number } | null
}

type Notice = { kind: 'success' | 'error' | 'info'; text: string } | null

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error ?? 'Request failed.')
  return payload as T
}

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function targetLabel(target: string) {
  return ({ precipitation_mm: 'Daily rainfall', temperature_c: 'Air temperature', humidity_pct: 'Relative humidity', tide_m: 'Daily high tide', sst_c: 'Sea-surface temperature', soil_moisture_pct: 'Soil moisture' } as Record<string, string>)[target] ?? target
}

function autoTargetFor(category: string, datasets: Dataset[]) {
  if (category === 'tides' && datasets.some((dataset) => !isCoastalStation(dataset.stateCode, dataset.regionName))) return undefined
  const preferred = category === 'tides'
    ? ['tide_m', 'sst_c', 'precipitation_mm']
    : category === 'crops'
      ? ['soil_moisture_pct', 'precipitation_mm', 'temperature_c']
      : ['precipitation_mm', 'tide_m', 'temperature_c', 'humidity_pct', 'sst_c', 'soil_moisture_pct']
  return preferred.find((target) => datasets.some((dataset) => dataset.columns.includes(target)))
}

function distanceKm(latitudeA: number, longitudeA: number, latitudeB: number, longitudeB: number) {
  const radians = Math.PI / 180
  const deltaLatitude = (latitudeB - latitudeA) * radians
  const deltaLongitude = (longitudeB - longitudeA) * radians
  const haversine = Math.sin(deltaLatitude / 2) ** 2
    + Math.cos(latitudeA * radians) * Math.cos(latitudeB * radians) * Math.sin(deltaLongitude / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(Math.max(0, 1 - haversine)))
}

function nearestRegionStation(latitude: number, longitude: number) {
  const stations = INDIAN_REGIONS.flatMap((region) => region.nodes
    .map((node) => ({ region, node, distance: distanceKm(latitude, longitude, node.latitude, node.longitude) })))
  return stations.reduce((nearest, station) => station.distance < nearest.distance ? station : nearest)
}

const chartConfig = {
  value: { label: 'Model mean', color: 'var(--chart-1)' },
} satisfies ChartConfig

const NASA_PLANET_IMAGES: Record<string, { src: string; alt: string }> = {
  Sun: { src: 'https://images-assets.nasa.gov/image/GSFC_20171208_Archive_e002035/GSFC_20171208_Archive_e002035~small.jpg', alt: 'NASA full-disk view of the Sun' },
  Moon: { src: 'https://images-assets.nasa.gov/image/GSFC_20171208_Archive_e000868/GSFC_20171208_Archive_e000868~medium.jpg', alt: 'NASA image of the full Moon' },
  Mercury: { src: 'https://images-assets.nasa.gov/image/PIA13477/PIA13477~medium.jpg', alt: 'NASA MESSENGER image showing scarps on Mercury' },
  Venus: { src: 'https://images-assets.nasa.gov/image/PIA00252/PIA00252~medium.jpg', alt: 'NASA computer-simulated global view of Venus' },
  Mars: { src: 'https://images-assets.nasa.gov/image/PIA00607/PIA00607~thumb.jpg', alt: 'NASA Hubble and Mars Global Surveyor view of Mars' },
  Jupiter: { src: 'https://images-assets.nasa.gov/image/PIA25726/PIA25726~medium.jpg', alt: 'NASA Juno image of Jupiter and Io' },
  Saturn: { src: 'https://images-assets.nasa.gov/image/PIA17218/PIA17218~medium.jpg', alt: 'NASA Cassini image of Saturn' },
  Uranus: { src: 'https://images-assets.nasa.gov/image/PIA01281/PIA01281~thumb.jpg', alt: 'NASA Hubble image of Uranus and its rings' },
  Neptune: { src: 'https://images-assets.nasa.gov/image/PIA02220/PIA02220~thumb.jpg', alt: 'NASA Voyager image of Neptune' },
}

function angularSeparationDegrees(a: EphemerisResponse['planets'][number], b: EphemerisResponse['planets'][number]) {
  const radians = Math.PI / 180
  const latitudeA = a.latitudeDeg * radians
  const latitudeB = b.latitudeDeg * radians
  const longitudeDifference = (b.longitudeDeg - a.longitudeDeg) * radians
  const cosine = Math.sin(latitudeA) * Math.sin(latitudeB) + Math.cos(latitudeA) * Math.cos(latitudeB) * Math.cos(longitudeDifference)
  return Math.acos(Math.max(-1, Math.min(1, cosine))) / radians
}

function StatePicker({ selected, onSelect }: { selected: string; onSelect: (state: IndianRegion) => void }) {
  return <div className="coast-state-grid" role="group" aria-label="Select an Indian state or union territory">
    {INDIAN_REGIONS.map((state) => <button key={state.code} className={`coast-state ${selected === state.code ? 'coast-state-active' : ''}`} type="button" aria-pressed={selected === state.code} onClick={() => onSelect(state)}>
      <span>{state.name}</span><small>{state.coast}</small>
    </button>)}
  </div>
}

function CoastalTelemetryPlot({ state, selectedStation, onSelect }: { state: IndianRegion; selectedStation: string; onSelect: (name: string) => void }) {
  const nodes = state.nodes
  const longitudes = nodes.map((node) => node.longitude)
  const latitudes = nodes.map((node) => node.latitude)
  const minLongitude = Math.min(...longitudes) - 0.35
  const maxLongitude = Math.max(...longitudes) + 0.35
  const minLatitude = Math.min(...latitudes) - 0.35
  const maxLatitude = Math.max(...latitudes) + 0.35
  const point = (longitude: number, latitude: number) => ({ x: 52 + ((longitude - minLongitude) / (maxLongitude - minLongitude || 1)) * 560, y: 30 + ((maxLatitude - latitude) / (maxLatitude - minLatitude || 1)) * 210 })
  const orderedNodes = [...nodes].sort((a, b) => b.latitude - a.latitude)
  const path = orderedNodes.map((node) => { const { x, y } = point(node.longitude, node.latitude); return `${x},${y}` }).join(' ')
  const activeNode = nodes.find((node) => node.name === selectedStation) ?? nodes[0]

  return <div className="coastal-telemetry-panel">
    <div className="telemetry-panel-head"><div><span className="research-eyebrow">TACTICAL STATION VIEW · {state.coast.toUpperCase()}</span><b>{state.name} observation network</b></div><span className="telemetry-live"><i/> COORDINATES ACTIVE</span></div>
    <div className="telemetry-hud-bar"><span>PROJECT SHASTRA PLOT</span><span><i/> STATUS · VISUAL PREVIEW</span></div>
    <div className="telemetry-plot-wrap">
      <div className="telemetry-coordinate telemetry-coordinate-top"><span>{maxLongitude.toFixed(2)}° E</span><span>{((maxLongitude + minLongitude) / 2).toFixed(2)}° E</span><span>{minLongitude.toFixed(2)}° E</span></div>
      <svg className="telemetry-plot" viewBox="0 0 660 270" role="group" aria-label={`${state.name} station coordinate plot, ${nodes.length} monitoring nodes. Select a point for station details.`}>
        <defs><radialGradient id="telemetry-water"><stop stopColor="#126f91" stopOpacity=".56"/><stop offset=".56" stopColor="#32245f" stopOpacity=".23"/><stop offset="1" stopColor="#04101d" stopOpacity=".12"/></radialGradient><linearGradient id="telemetry-route"><stop stopColor="#4fe1ce"/><stop offset=".52" stopColor="#62b8ff"/><stop offset="1" stopColor="#d39bff"/></linearGradient><filter id="telemetry-glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
        <rect width="660" height="270" fill="url(#telemetry-water)"/>
        {[0, 1, 2, 3, 4].map((step) => <g key={step}><line x1={52 + step * 140} x2={52 + step * 140} y1="18" y2="250" stroke="#75e7e8" strokeOpacity=".18" strokeDasharray="2 6"/><line x1="42" x2="640" y1={30 + step * 52} y2={30 + step * 52} stroke="#9b8cf2" strokeOpacity=".14" strokeDasharray="2 6"/></g>)}
        <line x1="42" x2="640" y1="141" y2="141" stroke="#ffbb69" strokeOpacity=".56" strokeDasharray="7 6"/>
        <text x="48" y="135" fill="#ffd18a" fontSize="8" letterSpacing="1.4">NETWORK MIDLINE</text>
        {nodes.length > 1 && <polyline className="telemetry-route" points={path} fill="none" stroke="url(#telemetry-route)" strokeOpacity=".84" strokeWidth="2" strokeDasharray="5 7"/>}
        {nodes.map((node, index) => { const { x, y } = point(node.longitude, node.latitude); const active = selectedStation === node.name; const color = node.kind === 'inland' ? '#ffad70' : ['#5eead4', '#53c8ff', '#b9a1ff', '#ff83b5'][index % 4]; return <g key={node.name} className="telemetry-node" role="button" tabIndex={0} aria-label={`Select ${node.name}, ${node.latitude.toFixed(4)} degrees north, ${node.longitude.toFixed(4)} degrees east`} aria-pressed={active} onClick={() => onSelect(node.name)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(node.name) } }}>
          <circle className="telemetry-node-halo" cx={x} cy={y} r={active ? 18 : 14} fill={active ? '#ffc46e' : color} fillOpacity={active ? '.28' : '.12'} stroke={active ? '#ffe1a3' : color} strokeOpacity=".92"/>
          <circle cx={x} cy={y} r={active ? 5 : 4} fill={active ? '#fff0b7' : color} filter="url(#telemetry-glow)"/>
          <text x={x + 14} y={y - 10} fill={active ? '#ffe1a3' : color} fontSize="10" fontWeight="600">{node.name}</text>
          <text x={x + 14} y={y + 4} fill="#a9bacf" fontSize="7">{node.latitude.toFixed(2)}° N · {node.longitude.toFixed(2)}° E</text>
        </g> })}
        <text x="50" y="263" fill="#668796" fontSize="8" letterSpacing="1.2">LATITUDE / LONGITUDE STATION PLOT · NOT TO SCALE</text>
      </svg>
      <div className="telemetry-coordinate telemetry-coordinate-side"><span>{maxLatitude.toFixed(2)}° N</span><span>{minLatitude.toFixed(2)}° N</span></div>
    </div>
    <div className="telemetry-panel-foot"><span className="telemetry-active-readout" aria-live="polite"><i/> {activeNode.name} · {activeNode.district} · {activeNode.kind === 'inland' ? 'INLAND' : 'COASTAL'}</span><span><i className="legend-cyan"/> Monitoring nodes</span><span><i className="legend-gold"/> Selected</span><span className="telemetry-count">{nodes.length.toString().padStart(2, '0')} REGISTERED NODES</span></div>
    <div className="telemetry-stage-line" aria-label="Stage 2 of 11, geography plot"><span>STAGE 02 / 11 · GEOGRAPHY PLOT</span><i aria-hidden="true"><b/></i><span>SCHEMATIC</span></div>
  </div>
}

function SectionTitle({ number, eyebrow, title, detail, icon: Icon }: { number: string; eyebrow: string; title: string; detail: string; icon: typeof Database }) {
  return <div className="research-title">
    <div className="research-step">{number}</div>
    <div className="research-title-copy"><div className="research-eyebrow"><Icon size={13} aria-hidden="true"/> {eyebrow}</div><h2>{title}</h2><p>{detail}</p></div>
  </div>
}

export type WorkspaceSection = 'overview' | 'regions' | 'data' | 'ephemeris' | 'pipeline' | 'forecasts' | 'field-windows'

export default function KalaWorkspace({ section = 'overview' }: { section?: WorkspaceSection }) {
  const needsDatasets = section === 'overview' || section === 'data' || section === 'pipeline'
  const needsRuns = section === 'overview' || section === 'regions' || section === 'pipeline' || section === 'forecasts' || section === 'field-windows'
  const { data: datasetResponse, error: datasetError, isValidating: isSyncingDatasets, mutate: refreshDatasets } = useSWR<{ datasets: Dataset[] }>(needsDatasets ? '/api/datasets' : null, fetchJson, {
    refreshInterval: 10_000,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
  })
  const { data: runResponse, error: runError, mutate: refreshRuns } = useSWR<{ runs: ModelRun[] }>(needsRuns ? '/api/model-runs' : null, fetchJson, { refreshInterval: 30_000 })
  const [stateCode, setStateCode] = useState('KA')
  const [station, setStation] = useState('Mangaluru')
  const [category, setCategory] = useState('weather')
  const [file, setFile] = useState<File | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const selectionInitialized = useRef(false)
  const runSelectionInitialized = useRef(false)
  const [target, setTarget] = useState('precipitation_mm')
  const [forecastDays, setForecastDays] = useState(7)
  const [includeCelestial, setIncludeCelestial] = useState(true)
  const [pending, setPending] = useState<'upload' | 'power' | 'train' | 'ephemeris' | 'location' | null>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const [activeRun, setActiveRun] = useState<ModelRun | null>(null)
  const [ephemerisDate, setEphemerisDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [ephemeris, setEphemeris] = useState<EphemerisResponse | null>(null)
  const [selectedPlanetName, setSelectedPlanetName] = useState<string | null>(null)
  const [cropThreshold, setCropThreshold] = useState(5)
  const [crop, setCrop] = useState('Paddy')

  const state = INDIAN_REGIONS.find((item) => item.code === stateCode) ?? INDIAN_REGIONS[3]
  const selectedStation = state.nodes.find((node) => node.name === station) ?? state.nodes[0]
  const datasets = useMemo(() => datasetResponse?.datasets ?? [], [datasetResponse?.datasets])
  const runs = useMemo(() => runResponse?.runs ?? [], [runResponse?.runs])
  useEffect(() => {
    if ((section !== 'forecasts' && section !== 'field-windows') || !runResponse || runSelectionInitialized.current) return
    runSelectionInitialized.current = true
    const initialRun = section === 'field-windows'
      ? runs.find((run) => run.targetColumn === 'precipitation_mm')
      : runs[0]
    if (!initialRun) return
    // Show a saved result when its results or field-planning panel is opened.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveRun(initialRun)
  }, [section, runResponse, runs])
  const hasStationHistory = datasets.some((dataset) => dataset.name.startsWith('NASA-POWER-') && dataset.category === 'weather' && dataset.stateCode === stateCode && dataset.regionName === selectedStation.name)
  const compatibleDatasets = datasets.filter((dataset) => dataset.stateCode === stateCode && dataset.columns.includes(target))
  const selectedDatasets = compatibleDatasets.filter((dataset) => selectedIds.includes(dataset.id))
  useEffect(() => {
    if (!datasetResponse || selectionInitialized.current) return
    selectionInitialized.current = true
    const candidates = datasets.filter((dataset) => dataset.columns.includes(target))
    const initialState = candidates.find((dataset) => dataset.stateCode === stateCode)?.stateCode ?? candidates[0]?.stateCode
    if (!initialState) return
    // Initialize selections after the asynchronous dataset response arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStateCode(initialState)
    setSelectedIds(candidates.filter((dataset) => dataset.stateCode === initialState).slice(0, 10).map((dataset) => dataset.id))
  }, [datasetResponse, datasets, stateCode, target])
  const sowingPoint = useMemo(() => activeRun?.targetColumn === 'precipitation_mm'
    ? activeRun.forecast.find((point) => point.value >= cropThreshold && point.value <= 50) ?? null
    : null, [activeRun, cropThreshold])
  const sowingDate = sowingPoint?.date ?? null
  const rainfallRange = useMemo(() => activeRun?.targetColumn === 'precipitation_mm' && activeRun.forecast.length
    ? { minimum: Math.min(...activeRun.forecast.map((point) => point.value)), maximum: Math.max(...activeRun.forecast.map((point) => point.value)) }
    : null, [activeRun])
  const chartData = useMemo(() => activeRun?.forecast.map((point) => ({ ...point, band: Math.max(0, point.upper - point.lower) })) ?? [], [activeRun])
  const selectedPlanet = ephemeris?.planets.find((planet) => planet.name === selectedPlanetName) ?? ephemeris?.planets[0]

  async function autoTrainAfterInsert(dataset: Dataset) {
    const related = [dataset, ...(datasets.filter((item) => item.stateCode === dataset.stateCode && selectedIds.includes(item.id)))]
    const uniqueRelated = [...new Map(related.map((item) => [item.id, item])).values()].slice(0, 10)
    const targetColumn = autoTargetFor(dataset.category, uniqueRelated)
    if (!targetColumn) {
      setNotice({ kind: 'info', text: `Saved ${dataset.name}. Auto-training will start when this region has a supported rainfall, tide, temperature, humidity, sea-temperature, or soil-moisture target.` })
      return
    }

    setPending('train')
    setNotice({ kind: 'info', text: `${dataset.name} is saved. Automatically training ${targetLabel(targetColumn)} from ${uniqueRelated.length} selected regional dataset${uniqueRelated.length === 1 ? '' : 's'}…` })
    try {
      const response = await fetch('/api/model-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          datasetIds: uniqueRelated.map((item) => item.id),
          stateCode: dataset.stateCode,
          regionName: INDIAN_REGIONS.find((item) => item.code === dataset.stateCode)?.name ?? dataset.regionName,
          targetColumn,
          forecastDays,
          includeCelestial,
        }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error ?? 'Automatic model training could not run.')
      setActiveRun(payload.run)
      setNotice({ kind: 'success', text: `Auto-training complete: ${targetLabel(targetColumn)} was scored on ${payload.run.metrics.holdoutSamples} unseen observations.` })
      await Promise.all([refreshDatasets(), refreshRuns()])
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Add compatible history and try again.'
      setNotice({ kind: 'info', text: `Dataset saved. Automatic training is waiting for compatible history: ${message}` })
    } finally {
      setPending(null)
    }
  }

  function selectStation(stationName: string, regionCode = stateCode) {
    setStation(stationName)
    if (!isCoastalStation(regionCode, stationName)) {
      if (target === 'tide_m') setTarget('precipitation_mm')
      if (category === 'tides') setCategory('weather')
    }
  }

  function setState(nextState: IndianRegion) {
    setStateCode(nextState.code)
    const initialStation = nextState.nodes[0]?.name ?? ''
    setStation(initialStation)
    if (!isCoastalStation(nextState.code, initialStation)) {
      if (target === 'tide_m') setTarget('precipitation_mm')
      if (category === 'tides') setCategory('weather')
    }
    setSelectedIds((current) => current.filter((id) => datasets.some((dataset) => dataset.id === id && dataset.stateCode === nextState.code && dataset.columns.includes(target === 'tide_m' && !isCoastalStation(nextState.code, initialStation) ? 'precipitation_mm' : target))))
    setNotice(null)
  }

  function selectMapState(code: string) {
    const nextState = INDIAN_REGIONS.find((item) => item.code === code)
    if (nextState) setState(nextState)
  }

  function selectTarget(nextTarget: string) {
    setTarget(nextTarget)
    const inCurrentRegion = datasets.filter((dataset) => dataset.stateCode === stateCode && dataset.columns.includes(nextTarget))
    if (inCurrentRegion.length) {
      setSelectedIds(inCurrentRegion.slice(0, 10).map((dataset) => dataset.id))
      return
    }

    const firstCompatible = datasets.find((dataset) => dataset.columns.includes(nextTarget))
    const nextState = firstCompatible && INDIAN_REGIONS.find((item) => item.code === firstCompatible.stateCode)
    if (!firstCompatible || !nextState) {
      setSelectedIds([])
      return
    }

    const nextStation = nextState.nodes.find((node) => node.name === firstCompatible.regionName) ?? nextState.nodes[0]
    setStateCode(nextState.code)
    setStation(nextStation?.name ?? '')
    setSelectedIds(datasets.filter((dataset) => dataset.stateCode === nextState.code && dataset.columns.includes(nextTarget)).slice(0, 10).map((dataset) => dataset.id))
  }

  async function uploadDataset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file) {
      setNotice({ kind: 'error', text: 'Choose a CSV file first.' })
      return
    }
    setPending('upload')
    setNotice(null)
    const body = new FormData()
    body.set('file', file)
    body.set('category', category)
    body.set('stateCode', stateCode)
    body.set('regionName', selectedStation.name)
    try {
      const response = await fetch('/api/datasets', { method: 'POST', body })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error ?? 'Upload failed.')
      setFile(null)
      const input = document.getElementById('dataset-file') as HTMLInputElement | null
      if (input) input.value = ''
      setSelectedIds((current) => [...new Set([...current, payload.dataset.id])])
      await refreshDatasets()
      await autoTrainAfterInsert(payload.dataset)
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Upload failed.' })
    } finally {
      setPending(null)
    }
  }

  async function importNasaPower() {
    setPending('power')
    setNotice(null)
    try {
      const response = await fetch('/api/nasa-power', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stateCode, station: selectedStation.name }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error ?? 'NASA POWER import failed.')
      setSelectedIds((current) => [...new Set([...current, payload.dataset.id])])
      await refreshDatasets()
      await autoTrainAfterInsert(payload.dataset)
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'NASA POWER import failed.' })
    } finally {
      setPending(null)
    }
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setNotice({ kind: 'error', text: 'Location access is not available in this browser. Choose a region and station manually.' })
      return
    }

    setPending('location')
    setNotice({ kind: 'info', text: 'Waiting for location permission to find the nearest listed Indian regional station…' })
    navigator.geolocation.getCurrentPosition((position) => {
      const nearest = nearestRegionStation(position.coords.latitude, position.coords.longitude)
      setPending(null)
      if (nearest.distance > 1000) {
        setNotice({ kind: 'error', text: 'Your location is more than 1,000 km from the listed Indian regions. Choose a region manually to use its NASA POWER point.' })
        return
      }
      setState(nearest.region)
      selectStation(nearest.node.name, nearest.region.code)
      setNotice({ kind: 'success', text: `Nearest station selected: ${nearest.node.name}, ${nearest.region.name}. Your precise location stays on this device; NASA receives only the catalog station coordinates.` })
    }, (error) => {
      setPending(null)
      const message = error.code === 1
        ? 'Location permission was denied. Allow location access in your browser, or choose a region manually.'
        : error.code === 3
          ? 'Location lookup timed out. Try again or choose a region manually.'
          : 'Your location could not be determined. Choose a region manually.'
      setNotice({ kind: 'error', text: message })
    }, { enableHighAccuracy: false, maximumAge: 60_000, timeout: 12_000 })
  }

  async function removeDataset(dataset: Dataset) {
    if (!window.confirm(`Delete ${dataset.name} and its shared private file? This removes it for every workspace visitor.`)) return
    try {
      const response = await fetch(`/api/datasets/${dataset.id}`, { method: 'DELETE' })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error ?? 'Delete failed.')
      setSelectedIds((current) => current.filter((id) => id !== dataset.id))
      setNotice({ kind: 'success', text: `${dataset.name} was removed from the shared workspace.` })
      await refreshDatasets()
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Delete failed.' })
    }
  }

  async function queryEphemeris() {
    setPending('ephemeris')
    setNotice(null)
    try {
      const response = await fetchJson<EphemerisResponse>(`/api/ephemeris?date=${encodeURIComponent(ephemerisDate)}`)
      setEphemeris(response)
      setNotice({ kind: 'success', text: `NASA JPL Horizons positions loaded for ${response.date}.` })
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Ephemeris request failed.' })
    } finally {
      setPending(null)
    }
  }

  async function trainModel() {
    if (!selectedDatasets.length) {
      setNotice({ kind: 'error', text: `Select at least one ${targetLabel(target).toLowerCase()} dataset for ${state.name} in the dataset library.` })
      return
    }
    setPending('train')
    setNotice({ kind: 'info', text: 'Building the station graph, training the temporal network, and evaluating a chronological holdout.' })
    try {
      const response = await fetch('/api/model-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasetIds: selectedDatasets.map((dataset) => dataset.id), stateCode, regionName: state.name, targetColumn: target, forecastDays, includeCelestial }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error ?? 'Training failed.')
      setActiveRun(payload.run)
      setNotice({ kind: 'success', text: `Model evaluated on ${payload.run.metrics.holdoutSamples} unseen observations from ${payload.run.metrics.testStart}.` })
      await refreshRuns()
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Training failed.' })
    } finally {
      setPending(null)
    }
  }

  function toggleDataset(id: string) {
    const dataset = datasets.find((item) => item.id === id)
    if (!dataset) return
    if (!dataset.columns.includes(target)) {
      setNotice({ kind: 'info', text: `${dataset.name} does not contain ${targetLabel(target).toLowerCase()} observations.` })
      return
    }

    const isSelected = selectedIds.includes(id)
    if (!isSelected && dataset.stateCode !== stateCode) {
      const nextState = INDIAN_REGIONS.find((item) => item.code === dataset.stateCode)
      if (nextState) {
        const nextStation = nextState.nodes.find((node) => node.name === dataset.regionName) ?? nextState.nodes[0]
        setStateCode(nextState.code)
        setStation(nextStation?.name ?? '')
      }
    }

    setSelectedIds((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current.filter((item) => datasets.some((candidate) => candidate.id === item && candidate.stateCode === dataset.stateCode && candidate.columns.includes(target))), id].slice(0, 10))
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null)
    setNotice(null)
  }

  const positionFormat = (value: number) => `${value.toFixed(2)}°`
const rightAscensionFormat = (degrees: number) => {
  const hours = degrees / 15
  const wholeHours = Math.floor(hours)
  const minutes = Math.floor((hours - wholeHours) * 60)
  const seconds = (((hours - wholeHours) * 60) - minutes) * 60
  return `${wholeHours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toFixed(1).padStart(4, '0')}s`
}

  return <section className="research-workspace" data-section={section} aria-label="Ecological Forecasting research workspace">
    {section === 'overview' && <div className="research-hero">
      <div className="research-hero-main">
        <div className="research-eyebrow"><span className="research-kicker-dot"/> ECOLOGICAL FORECASTING · OPEN RESEARCH WORKSPACE</div>
        <h2>From historical signals<br/><em>to testable forecasts.</em></h2>
        <p>Join coastal weather, tides, crops and celestial histories; train an experimental spatio-temporal graph network; measure each input against a held-out period.</p>
        <div className="research-hero-actions"><Link className="research-primary-link" href="/workspace/dataset-library">Build a dataset <Upload size={14}/></Link><Link className="research-secondary-link" href="/workspace/st-gnn-lab">Review the model <ChevronDown size={14}/></Link></div>
      </div>
      <div className="research-hero-aside">
        <div className="shared-badge"><Globe2 size={15}/> SHARED WITH LINK HOLDERS</div>
        <div className="research-stat"><span>{INDIAN_REGIONS.length}</span><small>states &amp; union territories</small></div>
        <div className="research-stat"><span>{datasets.length.toString().padStart(2, '0')}</span><small>shared datasets</small></div>
        <div className="research-stat"><span>{runs.length.toString().padStart(2, '0')}</span><small>saved model runs</small></div>
        <p>Uploads and experiment results are visible to everyone with this app link. Do not upload personal, confidential, or identifying data.</p>
      </div>
      <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-star star-one"/><div className="hero-star star-two"/>
    </div>}

    {notice && <div className={`research-notice research-notice-${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>
      {notice.kind === 'error' ? <AlertTriangle size={15}/> : notice.kind === 'success' ? <Check size={15}/> : <LoaderCircle size={15} className={pending ? 'spin' : ''}/>}
      <span>{notice.text}</span>
      <button type="button" className="notice-dismiss" onClick={() => setNotice(null)} aria-label="Dismiss message">×</button>
    </div>}

    {section === 'field-windows' && <section className="research-section field-planning-page">
      <SectionTitle number="06" eyebrow="RULE-BASED FIELD SCREEN · NOT AN ADVISORY" title="Find a planning window" detail="Choose an evaluated rainfall run, crop and minimum daily rain to screen candidate dates." icon={CalendarDays}/>
      <div className="field-planner-card">
        <div className="field-planner-controls">
          <label className="research-field"><span>EVALUATED RAINFALL RUN</span><select value={activeRun?.id ?? ''} onChange={(event) => setActiveRun(runs.find((run) => run.id === event.target.value) ?? null)} aria-label="Evaluated rainfall run"><option value="">Choose a saved run</option>{runs.filter((run) => run.targetColumn === 'precipitation_mm').map((run) => <option key={run.id} value={run.id}>{run.regionName} · {run.createdAt ? new Date(run.createdAt).toLocaleDateString() : run.metrics.testStart}</option>)}</select></label>
          <label className="research-field"><span>CROP</span><select value={crop} onChange={(event) => setCrop(event.target.value)}><option>Paddy</option><option>Millet</option><option>Groundnut</option><option>Coconut</option><option>Custom crop</option></select></label>
          <label className="research-field threshold-field"><span>MIN DAILY RAIN · MM</span><input type="number" min="0" max="50" step="1" value={cropThreshold} onChange={(event) => setCropThreshold(Number(event.target.value))}/></label>
        </div>
        <div className="field-window-result" aria-live="polite">{runError ? <><span className="research-eyebrow">RUN HISTORY UNAVAILABLE</span><b>Saved rainfall runs could not be loaded.</b><small>{runError instanceof Error ? runError.message : 'Check the shared run-history connection.'} <button className="text-button" type="button" onClick={() => refreshRuns()}>Retry</button></small></> : !runResponse ? <><span className="research-eyebrow">LOADING RUN HISTORY</span><b>Loading saved rainfall runs…</b><small>Connecting to the shared workspace.</small></> : !activeRun ? <><span className="research-eyebrow">AWAITING MODEL RUN</span><b>{runs.some((run) => run.targetColumn === 'precipitation_mm') ? 'Select a rainfall run to screen dates.' : 'No evaluated rainfall runs yet.'}</b><small>Run a rainfall forecast in the ST-GNN lab, then return here to explore candidate windows.</small></> : sowingDate ? <><span className="research-eyebrow">FIRST MATCHING DATE</span><b>{sowingDate}</b><small>{crop} · {sowingPoint?.value.toFixed(1)} mm/day predicted</small></> : <><span className="research-eyebrow">NO MATCH IN THIS HORIZON</span><b>Try another rainfall threshold.</b><small>{rainfallRange ? `Forecast range: ${rainfallRange.minimum.toFixed(1)}–${rainfallRange.maximum.toFixed(1)} mm/day. Lower the threshold or select another rainfall run.` : `No forecast day meets this screen for ${crop}.`}</small></>}</div>
        <p className="field-planner-caveat"><CircleHelp size={14}/> This screen is a model-based research aid, not agronomic advice or an auspicious-time recommendation.</p>
      </div>
    </section>}

    {section === 'regions' && <section className="research-section" id="regions">
      <SectionTitle number="01" eyebrow="INDIA · REGIONAL OBSERVATION NETWORK" title="Explore India’s state signals" detail="Inspect all 36 states and union territories. Weather coverage is available nationwide; tide forecasts remain coastal and depend on gauge data." icon={MapPin}/>
      <IndiaRiskExplorer runs={runs} selectedStateCode={stateCode} onSelectState={selectMapState}/>
      <StatePicker selected={stateCode} onSelect={setState}/>
      <CoastalTelemetryPlot state={state} selectedStation={selectedStation.name} onSelect={selectStation}/>
      <div className="state-detail-strip">
        <div className="state-coast-mark"><Waves size={19}/></div>
        <div><b>{state.name}</b><span>{state.coast} · {state.nodes.length} listed observation nodes</span></div>
        <label className="research-field station-select"><span>ACTIVE STATION</span><select value={selectedStation.name} onChange={(event) => selectStation(event.target.value)} aria-label="Active station">
          {state.nodes.map((node) => <option key={node.name} value={node.name}>{node.name} · {node.district} · {node.kind}</option>)}
        </select></label>
        <div className="coordinate-pair"><small>{selectedStation.latitude.toFixed(4)}° N</small><small>{selectedStation.longitude.toFixed(4)}° E</small></div>
        <button className="research-button" type="button" onClick={useCurrentLocation} disabled={pending !== null}>{pending === 'location' ? <LoaderCircle size={14} className="spin"/> : <MapPin size={14}/>} Use my location</button>
      </div>
      <div className="network-note"><Network size={14}/><span>Graph edges connect stations within a <b>450 km great-circle radius</b>; latitude/longitude in each CSV overrides the catalog point.</span><a href="https://power.larc.nasa.gov/" target="_blank" rel="noreferrer">NASA POWER ↗</a></div>
    </section>}

    {section === 'data' && <section className="research-section" id="data">
      <SectionTitle number="02" eyebrow="INGEST · VALIDATE · CATALOG" title="Bring the evidence together" detail="Import long-run weather observations or upload dated CSV files from tide gauges, crop records and JPL ephemerides." icon={Database}/>
      <div className="import-location-controls">
        <label className="research-field"><span>STATE OR UNION TERRITORY</span><select value={stateCode} onChange={(event) => { const region = INDIAN_REGIONS.find((item) => item.code === event.target.value); if (region) setState(region) }} aria-label="Region for data imports">{INDIAN_REGIONS.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}</select></label>
        <label className="research-field"><span>NASA POWER POINT</span><select value={selectedStation.name} onChange={(event) => selectStation(event.target.value)} aria-label="NASA POWER point for data imports">{state.nodes.map((node) => <option key={node.name} value={node.name}>{node.name} · {node.district} · {node.kind}</option>)}</select></label>
        <p>Weather imports use one catalog point in the selected region, not a full-region average. Tide-gauge datasets and tide forecasts are coastal only.</p>
      </div>
      <div className="data-source-grid">
        <article className="source-card source-card-primary">
          <div className="source-icon source-icon-cyan"><CloudDownload size={18}/></div>
          <div className="source-copy"><b>NASA POWER daily weather</b><span>Representative regional point · precipitation, air temperature and humidity · 1981 to latest available</span></div>
          <button className="research-button research-button-cyan" type="button" onClick={importNasaPower} disabled={pending !== null} aria-label={`Import NASA POWER daily weather for ${state.name} at ${selectedStation.name}`}>
            {pending === 'power' ? <LoaderCircle size={14} className="spin"/> : <CloudDownload size={14}/>} {hasStationHistory ? 'Refresh station history' : 'Import station'}
          </button>
        </article>
        <form className="upload-panel" onSubmit={uploadDataset}>
          <div className="upload-panel-heading"><div><div className="research-eyebrow">USER-SUPPLIED OBSERVATIONS</div><b>Upload a dated CSV</b></div><span className="max-file-label">MAX 10 MB</span></div>
          <div className="upload-controls">
            <label className="research-field"><span>DATA TYPE</span><select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="weather">Weather / climate</option><option value="tides" disabled={!isCoastalStation(state.code, selectedStation.name)}>Tides / sea level · coastal only</option><option value="crops">Crop / soil records</option><option value="ephemeris">Historical ephemeris</option><option value="other">Other observations</option>
            </select></label>
            <label className="research-field upload-file-field" htmlFor="dataset-file"><span>CSV FILE</span><span className={`file-drop ${file ? 'file-drop-ready' : ''}`}><FileText size={15}/><span>{file ? file.name : 'Choose a CSV file'}</span><Upload size={14}/></span><input id="dataset-file" type="file" accept=".csv,text/csv" onChange={handleFileChange}/></label>
            <button className="research-button" type="submit" disabled={pending !== null || !file}>{pending === 'upload' ? <LoaderCircle size={14} className="spin"/> : <Upload size={14}/>} Save to workspace</button>
          </div>
          <p className="upload-hint">Required time field: <code>date</code>, <code>timestamp</code>, or <code>time</code>. Uploads are validated and stored in private Blob storage.</p>
        </form>
      </div>
      <div className="data-source-footnote"><CircleHelp size={14}/><span>NASA POWER supplies daily meteorology. Add tide-gauge, soil and crop observations as CSV; planetary histories must be uploaded to test their contribution. The daily experiment predicts weather/sea variables; annual crop-yield forecasting needs a separate annual-frequency model.</span></div>

      <div className="dataset-list-header"><div><span className="research-eyebrow">SHARED DATA CATALOG</span><h3>{datasetError ? 'Catalog unavailable' : !datasetResponse ? 'Loading catalog…' : datasets.length ? `${datasets.length} dataset${datasets.length === 1 ? '' : 's'}` : 'No datasets yet'}</h3></div><button type="button" className="text-button" onClick={() => refreshDatasets()} disabled={isSyncingDatasets} aria-label={isSyncingDatasets ? 'Syncing shared dataset catalog' : 'Refresh shared dataset catalog'}><RefreshCw size={13} className={isSyncingDatasets ? 'spin' : undefined}/> {isSyncingDatasets ? 'Syncing…' : 'Refresh'}</button></div>
      {datasetError && <p className="inline-error" role="alert">{datasetError.message}. Try Refresh; if this keeps happening, check the project&apos;s Neon and Blob connections.</p>}
      {datasets.length ? <div className="dataset-table-wrap"><table className="dataset-table"><thead><tr><th scope="col">USE</th><th scope="col">DATASET</th><th scope="col">REGION</th><th scope="col">COVERAGE</th><th scope="col">ROWS</th><th scope="col">FIELDS</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead><tbody>
        {datasets.map((dataset) => <tr key={dataset.id}>
          <td><input type="checkbox" checked={selectedIds.includes(dataset.id)} onChange={() => toggleDataset(dataset.id)} aria-label={`Use ${dataset.name} for ${targetLabel(target)} training`} title={dataset.columns.includes(target) ? 'Selecting this dataset also selects its region for the model run.' : `This dataset does not contain ${targetLabel(target).toLowerCase()} observations.`}/></td>
          <td><div className="dataset-name"><b>{dataset.name}</b><span>{dataset.category} · {formatBytes(dataset.sizeBytes)}</span></div></td>
          <td>{dataset.regionName}<small className="table-subline">{INDIAN_REGIONS.find((item) => item.code === dataset.stateCode)?.name ?? dataset.stateCode}</small></td>
          <td>{dataset.dateStart ?? '—'}<small className="table-subline">to {dataset.dateEnd ?? '—'}</small></td>
          <td>{dataset.rowCount.toLocaleString()}</td>
          <td><div className="column-chips">{dataset.columns.slice(0, 4).map((column) => <span key={column}>{column}</span>)}{dataset.columns.length > 4 && <span>+{dataset.columns.length - 4}</span>}</div></td>
          <td><div className="dataset-actions"><a href={`/api/datasets/${dataset.id}/file`} aria-label={`Download ${dataset.name}`} title="Download CSV"><ArrowDownToLine size={14}/></a><button type="button" onClick={() => removeDataset(dataset)} aria-label={`Delete ${dataset.name}`} title="Delete shared dataset"><Trash2 size={14}/></button></div></td>
        </tr>)}
      </tbody></table></div> : <div className="empty-datasets" role={datasetError ? 'alert' : 'status'} aria-live="polite"><div className="empty-orbit"><Database size={21}/></div><div><b>{datasetError ? 'Dataset registry unavailable' : !datasetResponse ? 'Loading shared catalog…' : 'Your shared catalog is ready'}</b><p>{datasetError ? 'Reconnect the project services to load the catalog.' : !datasetResponse ? 'Connecting to the shared catalog…' : 'Import NASA POWER observations or upload a CSV to begin a real experiment.'}</p></div></div>}
      {datasets.length > 0 && <div className="selection-note"><Check size={13}/>{selectedDatasets.length} selected for the next model run <span>·</span> Selection is shared only in this browser session</div>}
    </section>}

    {section === 'ephemeris' && <section className="research-section" id="celestial-live">
      <SectionTitle number="03" eyebrow="POSITION SOURCE · NASA JPL HORIZONS" title="Query the sky, not a mock" detail="Fetch Earth-centered planetary positions, sky coordinates, and one-day apparent motion from NASA JPL Horizons." icon={Orbit}/>
      <div className="ephemeris-panel">
        <div className="ephemeris-controls"><div className="ephemeris-source"><div className="source-icon source-icon-gold"><Satellite size={17}/></div><div><b>JPL Horizons API</b><span>Live positions · geometric vectors · Earth-centered</span></div></div><label className="research-field ephemeris-date"><span>UTC CALENDAR DATE</span><input type="date" value={ephemerisDate} onChange={(event) => setEphemerisDate(event.target.value)}/></label><button className="research-button" type="button" onClick={queryEphemeris} disabled={pending !== null}>{pending === 'ephemeris' ? <LoaderCircle size={14} className="spin"/> : <Satellite size={14}/>} Fetch positions</button></div>
        {ephemeris ? <>
          <div className="planetary-grid" role="group" aria-label="Select a planet to inspect its sky position">
            {ephemeris.planets.map((planet) => <button className={`planetary-card ${selectedPlanet?.name === planet.name ? 'planetary-card-selected' : ''}`} key={planet.name} type="button" aria-pressed={selectedPlanet?.name === planet.name} onClick={() => setSelectedPlanetName(planet.name)}>
              <Image className="planetary-photo" src={NASA_PLANET_IMAGES[planet.name]?.src ?? NASA_PLANET_IMAGES.Sun.src} alt={NASA_PLANET_IMAGES[planet.name]?.alt ?? `NASA visual reference for ${planet.name}`} width={160} height={120} loading="lazy" unoptimized/>
              <span>{planet.name}</span><b>{positionFormat(planet.longitudeDeg)}</b>
              <small>Ecliptic latitude {planet.latitudeDeg.toFixed(2)}° · distance {planet.distanceAu.toFixed(3)} AU</small>
              <small>J2000 sky RA {rightAscensionFormat(planet.rightAscensionDeg)} · Dec {planet.declinationDeg.toFixed(2)}°</small>
              <small className="planet-motion">Daily longitude {planet.dailyMotionDeg === null ? 'unavailable' : `${planet.dailyMotionDeg >= 0 ? '+' : ''}${planet.dailyMotionDeg.toFixed(3)}°`} {planet.dailyMotionDeg !== null && (planet.dailyMotionDeg < -0.01 ? '· retrograde' : '· direct')}</small>
            </button>)}
          </div>
          {selectedPlanet && <article className="planet-detail-panel" aria-live="polite">
            <div className="planet-detail-heading"><div><span className="research-eyebrow">SELECTED BODY · JPL HORIZONS</span><h3>{selectedPlanet.name} in the sky</h3></div><span className="planet-detail-date">{ephemeris.date} UTC</span></div>
            <p>Geocentric position and apparent daily direction for the selected date.</p>
            <div className="planet-detail-grid">
              <div><span>ECLIPTIC LONGITUDE</span><b>{positionFormat(selectedPlanet.longitudeDeg)}</b><small>J2000 ecliptic frame</small></div>
              <div><span>DAILY MOTION</span><b>{selectedPlanet.dailyMotionDeg === null ? 'Unavailable' : `${selectedPlanet.dailyMotionDeg >= 0 ? '+' : ''}${selectedPlanet.dailyMotionDeg.toFixed(4)}° / day`}</b><small>{selectedPlanet.dailyMotionDeg === null ? 'No motion value returned' : selectedPlanet.dailyMotionDeg < -0.01 ? 'Apparent retrograde direction' : 'Apparent direct direction'}</small></div>
              <div><span>SKY COORDINATES</span><b>RA {rightAscensionFormat(selectedPlanet.rightAscensionDeg)}</b><small>Declination {selectedPlanet.declinationDeg.toFixed(3)}°</small></div>
              <div><span>EARTH DISTANCE</span><b>{selectedPlanet.distanceAu.toFixed(4)} AU</b><small>Ecliptic latitude {selectedPlanet.latitudeDeg.toFixed(3)}°</small></div>
            </div>
            <p className="planet-detail-note">“Retrograde” describes the apparent geocentric motion against the background sky; it is not a reversal of the planet&apos;s orbit. Positions are observational context, not a weather or hazard signal.</p>
          </article>}
          <div className="lunar-row"><MoonIcon/><div><b>{ephemeris.lunarPhase?.phase ?? 'Lunar phase unavailable'}</b><span>{ephemeris.lunarPhase ? `${ephemeris.lunarPhase.illuminationPct.toFixed(1)}% illuminated · ${ephemeris.lunarPhase.elongationDeg.toFixed(1)}° elongation` : '—'}</span></div><div className="node-readout">{ephemeris.lunarNodes.map((node) => <span key={node.name}>{node.name.split(' ')[0]} <b>{positionFormat(node.longitudeDeg)}</b></span>)}</div></div>
          {ephemeris.lunarPhase && <div className="tradition-tide-grid">
            <article className="tradition-panel"><span className="research-eyebrow">INDIAN SKY-CALENDAR LENS · OBSERVATIONAL</span><b>Tithi {Math.floor(ephemeris.lunarPhase.elongationDeg / 12) + 1} of 30</b><span>Computed as each 12° step in Sun–Moon elongation; the 15-step waxing and waning halves are traditional lunar-calendar divisions. This is a geometric teaching aid, not a complete regional pañcāṅga calculation.</span><small>Indian timekeeping traditions also used the Sun’s shadow (śaṅku/gnomon) and water clocks (ghaṭī); observing nakṣatra and lunar phases provided calendar context. Methods varied by text, place, and era.</small><small>Surya Siddhānta and later jyotiṣa traditions model celestial cycles mathematically. Their historical methods can be compared with modern ephemerides; Purāṇic narratives are cultural texts, not instrument-calibrated weather records.</small></article>
            <article className="tradition-panel tide-physics-panel"><span className="research-eyebrow">MODERN PHYSICS · TIDE-FORCING CONTEXT</span><b>Sun + Moon shape tidal forcing</b><span>The Moon’s and Sun’s differential gravity drives predictable astronomical tides; local coastline, bathymetry, winds, and pressure shape observed water levels and surge.</span><small>Planetary positions are shown for sky context. Their tidal influence at Earth is far smaller than the Moon’s and Sun’s; weather and climate forecasts need measured observations and validated models.</small></article>
          </div>}
          <CelestialAngleSummary ephemeris={ephemeris}/>
          <p className="ephemeris-caveat">{ephemeris.reference} Rahu/Ketu are derived mean lunar nodes, not physical planets. Coordinates shown are not sidereal; no ayanāṃśa correction is applied. NASA image-library thumbnails are visual references only and never training inputs.</p>
        </> : <div className="ephemeris-empty"><Atom size={18}/><span>Positions will appear here from the live JPL Horizons response. The network call runs on the server.</span></div>}
      </div>
    </section>}

    {section === 'pipeline' && <section className="research-section" id="pipeline">
      <SectionTitle number="04" eyebrow="TRAIN · VALIDATE · ABLATE" title="Run a controlled experiment" detail="Spatial aggregation and lag features feed a neural network; the final 20% of dates remain out of training for chronological validation." icon={FlaskConical}/>
      <div className="model-experiment-grid">
        <div className="model-config-card">
          <div className="model-config-heading"><div><span className="research-eyebrow">EXPERIMENT CONFIGURATION</span><h3>One target. One held-out test.</h3></div><span className="protocol-tag">DAILY · ST-GNN</span></div>
          <div className="model-form-grid">
            <label className="research-field"><span>FORECAST TARGET</span><select value={target} onChange={(event) => selectTarget(event.target.value)}>
              <option value="precipitation_mm">Rainfall · mm/day</option><option value="temperature_c">Air temperature · °C</option><option value="humidity_pct">Relative humidity · %</option><option value="tide_m" disabled={!isCoastalStation(stateCode, station)}>Tide height · m · coastal only</option><option value="sst_c">Sea surface temperature · °C</option><option value="soil_moisture_pct">Soil moisture · %</option>
            </select></label>
            <label className="research-field"><span>FORECAST HORIZON</span><select value={forecastDays} onChange={(event) => setForecastDays(Number(event.target.value))}><option value={7}>7 days</option><option value={14}>14 days</option></select></label>
          </div>
          <fieldset className="model-dataset-picker">
            <legend>DATASETS FOR {targetLabel(target).toUpperCase()} · {state.name.toUpperCase()}</legend>
            {compatibleDatasets.length ? <div className="model-dataset-options">{compatibleDatasets.map((dataset) => <label key={dataset.id} className="model-dataset-option"><input type="checkbox" checked={selectedIds.includes(dataset.id)} onChange={() => toggleDataset(dataset.id)} aria-label={`Use ${dataset.name} for ${targetLabel(target)}`}/><span><b>{dataset.name}</b><small>{dataset.regionName} · {dataset.dateStart ?? '—'} to {dataset.dateEnd ?? '—'} · {dataset.rowCount.toLocaleString()} rows</small></span></label>)}</div> : <p className="model-dataset-empty">No saved dataset in this region contains {targetLabel(target).toLowerCase()} observations. <Link href="/workspace/dataset-library">Add compatible data</Link></p>}
            <small className="model-dataset-help">Choose one or more matching datasets from the same region. Up to 10 can be used in a run.</small>
          </fieldset>
          <label className="celestial-toggle"><input type="checkbox" checked={includeCelestial} onChange={(event) => setIncludeCelestial(event.target.checked)}/><span className="toggle-mark"/><span><b>Include historical celestial features</b><small>Uses uploaded ephemeris columns or fetches up to one year of historical NASA JPL positions; a second model removes them for the same holdout comparison.</small></span></label>
          <div className="model-run-footer"><span><Database size={13}/>{!datasetResponse && !datasetError ? 'Loading datasets…' : datasetError ? 'Dataset catalog unavailable' : `${selectedDatasets.length} of ${compatibleDatasets.length} compatible datasets selected`}</span><button type="button" className="research-button research-button-primary" onClick={trainModel} disabled={pending !== null || !datasetResponse || Boolean(datasetError) || selectedDatasets.length === 0}>{pending === 'train' ? <LoaderCircle size={14} className="spin"/> : <Play size={13}/>} {includeCelestial ? 'Train & compare' : 'Train model'}</button></div>
          {datasetError && <p className="inline-error" role="alert">{datasetError.message}. Refresh the catalog and try again.</p>}
          {runError && <p className="inline-error" role="alert">{runError.message}</p>}
          {selectedDatasets.length > 0 && <p className="selected-source-list">Inputs: {selectedDatasets.map((dataset) => dataset.name).join(' · ')}</p>}
        </div>
        <div className="architecture-card">
          <span className="research-eyebrow">MODEL PIPELINE</span>
          <ol className="architecture-list"><li><span>01</span><div><b>Join &amp; validate</b><small>Normalize dates, station IDs, units and missing values.</small></div></li><li><span>02</span><div><b>Build spatial graph</b><small>Great-circle neighbor messages within 450 km.</small></div></li><li><span>03</span><div><b>Encode temporal context</b><small>1 / 3 / 7-day lags, rolling mean and annual cycle.</small></div></li><li><span>04</span><div><b>Fit neural regressor</b><small>Graph context → Dense 32 → Dense 16 → target.</small></div></li><li><span>05</span><div><b>Hold out &amp; ablate</b><small>Chronological 80 / 20 test; repeat without planet inputs.</small></div></li></ol>
          <div className="graph-equation"><code>hᵢ(t) = f( yᵢ[t−1,−3,−7], meanⱼ∈N(i) yⱼ[t−1], season(t), xᵢ(t−1) )</code></div>
        </div>
      </div>
      {activeRun && <article className="pipeline-result" aria-live="polite">
        <div className="pipeline-result-heading"><div><span className="research-eyebrow">LATEST EVALUATION · {activeRun.metrics.testStart}—{activeRun.metrics.testEnd}</span><h3>{activeRun.regionName} · {targetLabel(activeRun.targetColumn)}</h3></div><Link href="/workspace/forecasts">Open full results <span aria-hidden="true">→</span></Link></div>
        <div className="pipeline-result-metrics"><div><span>HOLDOUT RMSE</span><b>{activeRun.metrics.rmse}</b></div><div><span>UNSEEN SAMPLES</span><b>{activeRun.metrics.holdoutSamples.toLocaleString()}</b></div><div><span>TRAINING SAMPLES</span><b>{activeRun.metrics.trainingSamples.toLocaleString()}</b></div></div>
        {activeRun.ablation.available ? <div className="pipeline-compare-result"><span>WITHOUT CELESTIAL · RMSE <b>{activeRun.ablation.baselineRmse}</b></span><span>WITH CELESTIAL · RMSE <b>{activeRun.ablation.celestialRmse}</b></span><strong>{activeRun.ablation.improvementPct! > 0 ? '+' : ''}{activeRun.ablation.improvementPct}%</strong><small>{activeRun.ablation.betterWithCelestial ? 'lower RMSE with celestial inputs' : 'RMSE change with celestial inputs'}</small></div> : <p className="pipeline-compare-unavailable"><b>Celestial comparison not available.</b> {activeRun.ablation.reason ?? 'No historical celestial features were found in the selected data.'}</p>}
      </article>}
    </section>}

    {section === 'forecasts' && <section className="research-section" id="forecast-chart">
      <SectionTitle number="05" eyebrow="OUT-OF-SAMPLE RESULTS · NOT AN ADVISORY" title="Forecasts with their uncertainty" detail="Model predictions are compared with unseen historical observations. Use independent operational forecasts for decisions." icon={Waves}/>
      <HourlyWeatherForecast/>
      {activeRun ? <div className="results-panel">
        <div className="results-heading"><div><span className="research-eyebrow">{activeRun.regionName.toUpperCase()} · {targetLabel(activeRun.targetColumn).toUpperCase()}</span><h3>{activeRun.metrics.testStart} – {activeRun.metrics.testEnd} <span>· holdout</span></h3></div><button className="text-button" type="button" onClick={() => setActiveRun(null)}>Clear result</button></div>
        <div className="result-metrics"><div><span>HOLDOUT RMSE</span><b>{activeRun.metrics.rmse}</b><small>{targetLabel(activeRun.targetColumn)}</small></div><div><span>HOLDOUT MAE</span><b>{activeRun.metrics.mae}</b><small>{activeRun.metrics.holdoutSamples.toLocaleString()} unseen rows</small></div><div><span>HOLDOUT MSE</span><b>{activeRun.metrics.mse}</b><small>Squared target units</small></div><div><span>R² / NSE</span><b>{activeRun.metrics.r2.toFixed(3)}</b><small>Variance skill</small></div><div><span>PEARSON r</span><b>{activeRun.metrics.correlation.toFixed(3)}</b><small>Linear association</small></div><div><span>GRAPH NODES</span><b>{activeRun.metrics.stations}</b><small>{activeRun.metrics.graphEdges} edges · {activeRun.metrics.trainingSamples.toLocaleString()} fit rows</small></div></div>
        <div className="forecast-chart-card"><div className="forecast-chart-heading"><div><b>Next {activeRun.forecast.length} days</b><span>Forecast based on the most recent observations</span></div><span className="uncertainty-chip">Heuristic ±1.645 × RMSE · uncalibrated</span></div>
          <ChartContainer config={chartConfig} className="h-[260px] w-full">
            <LineChart data={chartData} accessibilityLayer margin={{ top: 12, right: 12, left: 2, bottom: 2 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5"/>
              <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={9} tick={{ fill: '#85899a', fontSize: 10 }} tickFormatter={(value: string) => value.slice(5)}/>
              <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: '#85899a', fontSize: 10 }} domain={['auto', 'auto']}/>
              <ChartTooltip content={<ChartTooltipContent labelFormatter={(value) => `UTC ${String(value)}`} formatter={(value, name) => [Number(value).toFixed(2), name === 'value' ? 'Forecast' : String(name)]}/>}/>
              <Area dataKey="lower" stackId="confidence" type="monotone" stroke="none" fill="transparent" tooltipType="none"/>
              <Area dataKey="band" stackId="confidence" type="monotone" stroke="none" fill="var(--color-value)" fillOpacity={0.12} tooltipType="none"/>
              <Line dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--color-value)' }} activeDot={{ r: 5 }}/>
            </LineChart>
          </ChartContainer>
          <div className="chart-range-caption"><span>{activeRun.forecast[0]?.date}</span><span>mean daily {targetLabel(activeRun.targetColumn).toLowerCase()}</span><span>{activeRun.forecast.at(-1)?.date}</span></div>
        </div>
        <div className="ablation-card"><div className="ablation-icon"><FlaskConical size={16}/></div><div className="ablation-copy"><b>Celestial-feature ablation</b><span>{activeRun.ablation.available ? `Same chronological holdout · ${activeRun.ablation.celestialFeatureCount ?? activeRun.modelConfig.celestialFeatures?.length ?? 0} uploaded celestial features tested against a model without them.` : activeRun.ablation.reason ?? 'No historical celestial features were available in the selected data.'}</span></div>{activeRun.ablation.available ? <div className="ablation-score-pair" aria-label={`Baseline RMSE ${activeRun.ablation.baselineRmse}; celestial RMSE ${activeRun.ablation.celestialRmse}`}><span>WITHOUT <b>{activeRun.ablation.baselineRmse}</b></span><span>WITH <b>{activeRun.ablation.celestialRmse}</b></span><div className={`ablation-result ${activeRun.ablation.betterWithCelestial ? 'ablation-positive' : 'ablation-neutral'}`}><strong>{activeRun.ablation.improvementPct! > 0 ? '+' : ''}{activeRun.ablation.improvementPct}%</strong><small>{activeRun.ablation.betterWithCelestial ? 'lower RMSE' : 'RMSE change'}</small></div></div> : <span className="not-tested-tag">NOT TESTED</span>}</div>
        <div className="forecast-conditions"><CircleHelp size={14}/><span>{activeRun.modelConfig.forecastDrivers} The uncertainty band is a heuristic, not a calibrated prediction interval.</span></div>
        <div className="sowing-planner" id="sowing-windows"><div className="sowing-copy"><span className="research-eyebrow">RULE-BASED FIELD SCREEN · NOT A MUHURTA CLAIM</span><h3>Field planning window</h3><p>Choose a local crop and minimum predicted daily rain; screening is an editable research threshold, not agronomic advice.</p></div><div className="sowing-controls"><label className="research-field"><span>CROP</span><select value={crop} onChange={(event) => setCrop(event.target.value)}><option>Paddy</option><option>Millet</option><option>Groundnut</option><option>Coconut</option><option>Custom crop</option></select></label><label className="research-field threshold-field"><span>MIN DAILY RAIN · MM</span><input type="number" min="0" max="50" step="1" value={cropThreshold} onChange={(event) => setCropThreshold(Number(event.target.value))}/></label><div className="sowing-window-result">{activeRun.targetColumn !== 'precipitation_mm' ? <span>Run a rainfall model to screen dates.</span> : sowingDate ? <><b>{sowingDate}</b><small>{crop} · first day in threshold band</small></> : <span>No forecast day in the selected range meets this threshold.</span>}</div></div></div>
      </div> : runError ? <div className="empty-forecast" role="alert"><div className="empty-chart-icon"><AlertTriangle size={20}/></div><div><b>Saved forecast history is unavailable</b><p>{runError instanceof Error ? runError.message : 'The shared run history could not be loaded.'} <button className="text-button" type="button" onClick={() => refreshRuns()}>Retry</button></p></div></div> : !runResponse ? <div className="empty-forecast" role="status"><div className="empty-chart-icon"><LoaderCircle size={20} className="spin"/></div><div><b>Loading saved forecasts</b><p>Connecting to the shared model-run history…</p></div></div> : <div className="empty-forecast"><div className="empty-chart-icon"><Waves size={20}/></div><div><b>Waiting for the first evaluated run</b><p>Choose one or more datasets above and run the training workflow. The chart will only display model output after a chronological holdout is scored.</p></div></div>}
    </section>}

    {(section === 'pipeline' || section === 'forecasts') && <section className="research-section history-section" aria-labelledby="history-heading">
      <div className="dataset-list-header"><div><span className="research-eyebrow">REPRODUCIBILITY</span><h3 id="history-heading">Shared run history</h3></div><button type="button" className="text-button" onClick={() => refreshRuns()}><RefreshCw size={13}/> Refresh</button></div>
      {runs.length ? <div className="run-history-list">{runs.map((run) => <button type="button" className={`run-history-row ${activeRun?.id === run.id ? 'run-history-active' : ''}`} key={run.id} onClick={() => setActiveRun(run)}><span className="run-history-dot"/><span className="run-history-name"><b>{run.regionName} · {targetLabel(run.targetColumn)}</b><small>{run.metrics.testStart}–{run.metrics.testEnd} · {run.metrics.holdoutSamples} holdout rows</small></span><span className="run-history-rmse">RMSE <b>{run.metrics.rmse}</b></span><span className="run-history-date">{run.createdAt ? new Date(run.createdAt).toLocaleDateString() : 'Saved'}</span></button>)}</div> : <p className="history-empty">Model configurations and results are saved to Neon after the first successful run.</p>}
      <div className="shared-research-note"><Globe2 size={14}/><span>Shared workspace mode: visitors can see, upload, download and remove every dataset and view every model run. Private file storage protects the provider URLs; this public app intentionally streams files to link holders.</span></div>
    </section>}

    <div className="science-footer"><span><Orbit size={14}/> ECOLOGICAL FORECASTING · EXPERIMENTAL CLIMATE RESEARCH</span><span>Planetary timing is a hypothesis, not an established climate forcing. Ablation is a test, not proof of causality.</span><a href="https://ssd.jpl.nasa.gov/horizons/" target="_blank" rel="noreferrer">JPL Horizons ↗</a></div>
  </section>
}

function CelestialAngleSummary({ ephemeris }: { ephemeris: EphemerisResponse }) {
  const moon = ephemeris.planets.find((planet) => planet.name === 'Moon')
  const jupiter = ephemeris.planets.find((planet) => planet.name === 'Jupiter')
  const saturn = ephemeris.planets.find((planet) => planet.name === 'Saturn')
  const angles = [
    { label: 'Sun–Moon elongation', value: ephemeris.lunarPhase?.elongationDeg, source: 'JPL lunar phase' },
    { label: 'Moon–Jupiter / Bṛhaspati', value: moon && jupiter ? angularSeparationDegrees(moon, jupiter) : undefined, source: 'Derived from JPL vectors' },
    { label: 'Moon–Saturn separation', value: moon && saturn ? angularSeparationDegrees(moon, saturn) : undefined, source: 'Derived from JPL vectors' },
  ].filter((angle): angle is { label: string; value: number; source: string } => Number.isFinite(angle.value))

  return <div className="celestial-angle-panel">
    <div className="celestial-angle-heading"><span className="research-eyebrow">ANGULAR GEOMETRY</span><small>Earth-centered ecliptic directions</small></div>
    <div className="celestial-angle-grid">{angles.map((angle) => <div key={angle.label}><span>{angle.label}</span><b>{angle.value.toFixed(1)}°</b><small>{angle.source}</small></div>)}</div>
    <p>These angles are measured or derived from JPL ephemerides; they are descriptive features to test, not proof of a climate or tide cause.</p>
  </div>
}

function MoonIcon() {
  return <span className="moon-phase-glyph" aria-hidden="true">◐</span>
}
