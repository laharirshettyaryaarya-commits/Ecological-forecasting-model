'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, CloudRain, MapPin, Orbit, ShieldAlert, Snowflake, Sun, Waves, Wind, type LucideIcon } from 'lucide-react'
import type { ExpressionSpecification, FilterSpecification, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl'
import { COASTAL_STATES, INDIAN_REGIONS, isCoastalRegion } from '@/lib/kala/regions'

type RiskRun = {
  stateCode: string
  targetColumn: string
  forecast: Array<{ date: string; value: number; lower: number; upper: number }>
  createdAt?: string
  metrics?: { rmse?: number; mae?: number }
}

type LayerId = 'rainfall' | 'tide' | 'snowfall' | 'flood' | 'cyclone' | 'tsunami' | 'seasonal'
type HazardAlert = { name: string; layer: LayerId; icon: LucideIcon; signal?: string; color: string }

const HAZARD_ALERTS: HazardAlert[] = [
  { name: 'Heavy rainfall', layer: 'rainfall', icon: CloudRain, signal: 'precipitation_mm', color: 'rain' },
  { name: 'Drought stress', layer: 'seasonal', icon: ShieldAlert, color: 'drought' },
  { name: 'Heatwave', layer: 'seasonal', icon: Sun, color: 'heat' },
  { name: 'Snowfall', layer: 'snowfall', icon: Snowflake, color: 'snow' },
  { name: 'Flood risk', layer: 'flood', icon: Waves, color: 'flood' },
  { name: 'Tsunami', layer: 'tsunami', icon: Orbit, color: 'tsunami' },
  { name: 'High winds', layer: 'cyclone', icon: Wind, color: 'wind' },
  { name: 'Coastal tide', layer: 'tide', icon: Waves, signal: 'tide_m', color: 'tide' },
]

type AdminArea = { featureName: string; label: string }

type LayerDefinition = {
  id: LayerId
  label: string
  targetColumn?: string
  unit?: string
  icon: LucideIcon
  explanation: string
}

const INDIA_ADMIN_AREAS: AdminArea[] = [
  { featureName: 'ANDAMAN & NICOBAR', label: 'Andaman & Nicobar Islands' },
  { featureName: 'ANDHRA PRADESH', label: 'Andhra Pradesh' },
  { featureName: 'ARUNACHAL PRADESH', label: 'Arunachal Pradesh' },
  { featureName: 'ASSAM', label: 'Assam' },
  { featureName: 'BIHAR', label: 'Bihar' },
  { featureName: 'CHANDIGARH', label: 'Chandigarh' },
  { featureName: 'CHHATTISGARH', label: 'Chhattisgarh' },
  { featureName: 'DADRA,NAGAR HAVELI,DAMAN & DIU', label: 'Dadra & Nagar Haveli and Daman & Diu' },
  { featureName: 'DELHI', label: 'Delhi' },
  { featureName: 'GOA', label: 'Goa' },
  { featureName: 'GUJARAT', label: 'Gujarat' },
  { featureName: 'HARYANA', label: 'Haryana' },
  { featureName: 'HIMACHAL PRADESH', label: 'Himachal Pradesh' },
  { featureName: 'JHARKHAND', label: 'Jharkhand' },
  { featureName: 'JAMMU & KASHMIR', label: 'Jammu & Kashmir' },
  { featureName: 'KARNATAKA', label: 'Karnataka' },
  { featureName: 'KERALA', label: 'Kerala' },
  { featureName: 'LADAKH', label: 'Ladakh' },
  { featureName: 'LAKSHADWEEP', label: 'Lakshadweep' },
  { featureName: 'MADHYA PRADESH', label: 'Madhya Pradesh' },
  { featureName: 'MAHARASHTRA', label: 'Maharashtra' },
  { featureName: 'MANIPUR', label: 'Manipur' },
  { featureName: 'MEGHALAYA', label: 'Meghalaya' },
  { featureName: 'MIZORAM', label: 'Mizoram' },
  { featureName: 'NAGALAND', label: 'Nagaland' },
  { featureName: 'ODISHA', label: 'Odisha' },
  { featureName: 'PUDUCHERRY', label: 'Puducherry' },
  { featureName: 'PUNJAB', label: 'Punjab' },
  { featureName: 'RAJASTHAN', label: 'Rajasthan' },
  { featureName: 'SIKKIM', label: 'Sikkim' },
  { featureName: 'TAMIL NADU', label: 'Tamil Nadu' },
  { featureName: 'TELANGANA', label: 'Telangana' },
  { featureName: 'TRIPURA', label: 'Tripura' },
  { featureName: 'UTTAR PRADESH', label: 'Uttar Pradesh' },
  { featureName: 'UTTARAKHAND', label: 'Uttarakhand' },
  { featureName: 'WEST BENGAL', label: 'West Bengal' },
]

const LAYERS: LayerDefinition[] = [
  { id: 'rainfall', label: 'Rainfall', targetColumn: 'precipitation_mm', unit: 'mm/day', icon: CloudRain, explanation: 'Daily rainfall model output over the run horizon. Map colors compare available state runs; they are not official warning thresholds.' },
  { id: 'tide', label: 'Tide height', targetColumn: 'tide_m', unit: 'm', icon: Waves, explanation: 'Tide-gauge model output only. Astronomical tide is not the same as storm surge or coastal flood probability.' },
  { id: 'snowfall', label: 'Snowfall', icon: Snowflake, explanation: 'Snowfall is not modelled in the regional ST-GNN yet. It needs observed snow depth or snowfall records; rain and temperature alone do not establish snow hazard.' },
  { id: 'flood', label: 'Flood', icon: ShieldAlert, explanation: 'Flood probability is not yet modelled. It needs calibrated runoff, elevation, drainage and river/coastal inundation observations.' },
  { id: 'cyclone', label: 'Storm / cyclone', icon: Wind, explanation: 'Cyclone risk is not yet modelled. It needs wind, pressure and storm-track data; rainfall or planet positions alone are not enough.' },
  { id: 'tsunami', label: 'Tsunami', icon: Orbit, explanation: 'Tsunami prediction is not generated here. It requires seismic observations and official INCOIS warning products.' },
  { id: 'seasonal', label: 'Seasonal outlook', icon: CalendarDays, explanation: 'The current neural model produces 3–14 day forecasts. A months-ahead monsoon outlook needs a separate seasonal model and out-of-sample validation.' },
]

const COLORS = { low: 'rgb(34, 211, 238)', lowerMid: 'rgb(59, 130, 246)', mid: 'rgb(139, 92, 246)', upperMid: 'rgb(236, 72, 153)', high: 'rgb(251, 113, 133)', coastal: 'rgb(20, 55, 74)', inland: 'rgb(17, 36, 50)', empty: 'rgb(12, 27, 38)' }

function normalizeName(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z]/g, '')
}

function areaFromFeatureName(featureName: string) {
  return INDIA_ADMIN_AREAS.find((area) => normalizeName(area.featureName) === normalizeName(featureName))
}

const AREA_REGION_CODES: Record<string, string> = {
  'ANDAMAN & NICOBAR': 'AN',
  'DADRA,NAGAR HAVELI,DAMAN & DIU': 'DN',
}

function regionForArea(area: AdminArea | undefined) {
  if (!area) return undefined
  const code = AREA_REGION_CODES[area.featureName]
  if (code) return INDIAN_REGIONS.find((region) => region.code === code)
  const name = normalizeName(area.label)
  return INDIAN_REGIONS.find((region) => normalizeName(region.name) === name || (region.code === 'OD' && name === 'orissa'))
}

function areaForStateCode(code: string) {
  const region = INDIAN_REGIONS.find((item) => item.code === code)
  return region ? INDIA_ADMIN_AREAS.find((area) => regionForArea(area)?.code === region.code) : undefined
}

function latestRun(runs: RiskRun[], stateCode: string, targetColumn: string) {
  return runs.find((run) => run.stateCode === stateCode && run.targetColumn === targetColumn)
}

function peakForecast(run: RiskRun | undefined) {
  if (!run?.forecast.length) return undefined
  return run.forecast.reduce((peak, point) => point.value > peak.value ? point : peak)
}

function fillExpression(runs: RiskRun[], layer: LayerDefinition): ExpressionSpecification {
  const eligibleRegions = layer.targetColumn === 'tide_m' ? COASTAL_STATES : INDIAN_REGIONS
  const availableValues = eligibleRegions.flatMap((state) => {
    if (!layer.targetColumn) return []
    const peak = peakForecast(latestRun(runs, state.code, layer.targetColumn))
    return peak && Number.isFinite(peak.value) ? [peak.value] : []
  }).sort((a, b) => a - b)
  const quantiles = [0.2, 0.4, 0.6, 0.8].map((quantile) => availableValues[Math.floor((availableValues.length - 1) * quantile)])
  const pairs: string[] = []

  for (const area of INDIA_ADMIN_AREAS) {
    const region = regionForArea(area)
    const tideUnavailable = layer.targetColumn === 'tide_m' && region && !isCoastalRegion(region.code)
    const peak = region && !tideUnavailable && layer.targetColumn ? peakForecast(latestRun(runs, region.code, layer.targetColumn)) : undefined
    const color = !region || tideUnavailable
      ? COLORS.inland
      : !peak
        ? COLORS.coastal
        : peak.value <= (quantiles[0] ?? peak.value)
          ? COLORS.low
          : peak.value <= (quantiles[1] ?? peak.value)
            ? COLORS.lowerMid
            : peak.value <= (quantiles[2] ?? peak.value)
              ? COLORS.mid
              : peak.value <= (quantiles[3] ?? peak.value)
                ? COLORS.upperMid
                : COLORS.high
    pairs.push(area.featureName, color)
  }

  return ['match', ['get', 'STNAME'], ...pairs, COLORS.empty] as unknown as ExpressionSpecification
}

export default function IndiaRiskExplorer({ runs, selectedStateCode, onSelectState }: {
  runs: RiskRun[]
  selectedStateCode: string
  onSelectState: (stateCode: string) => void
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const onSelectStateRef = useRef(onSelectState)
  const [selectedAreaName, setSelectedAreaName] = useState(() => areaForStateCode(selectedStateCode)?.featureName ?? 'KARNATAKA')
  const [layerId, setLayerId] = useState<LayerId>('rainfall')
  const [mapLoaded, setMapLoaded] = useState(false)
  const [mapError, setMapError] = useState(false)

  useEffect(() => {
    onSelectStateRef.current = onSelectState
  }, [onSelectState])

  const selectedArea = useMemo(() => areaFromFeatureName(selectedAreaName) ?? INDIA_ADMIN_AREAS[15], [selectedAreaName])
  const selectedRegion = regionForArea(selectedArea)
  const selectedLayer = LAYERS.find((layer) => layer.id === layerId) ?? LAYERS[0]
  const selectedRun = selectedRegion && selectedLayer.targetColumn && (selectedLayer.targetColumn !== 'tide_m' || isCoastalRegion(selectedRegion.code))
    ? latestRun(runs, selectedRegion.code, selectedLayer.targetColumn)
    : undefined
  const selectedPeak = peakForecast(selectedRun)
  const selectedTargetColumn = selectedLayer.targetColumn
  const rankingRegions = selectedTargetColumn === 'tide_m' ? COASTAL_STATES : INDIAN_REGIONS
  const regionalSignals = selectedTargetColumn ? rankingRegions.flatMap((state) => {
    const peak = peakForecast(latestRun(runs, state.code, selectedTargetColumn))
    return peak && Number.isFinite(peak.value) ? [{ state, peak }] : []
  }).sort((a, b) => b.peak.value - a.peak.value).slice(0, 3) : []

  useEffect(() => {
    const area = areaForStateCode(selectedStateCode)
    if (!area) return
    // Keep this local map selection synchronized with state changes from the parent workspace.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedAreaName(area.featureName)
  }, [selectedStateCode])

  useEffect(() => {
    let cancelled = false
    let currentMap: MapLibreMap | null = null

    async function initializeMap() {
      try {
        const [maplibre, pmtiles] = await Promise.all([import('maplibre-gl'), import('pmtiles')])
        if (cancelled || !mapContainerRef.current) return

        maplibre.setWorkerUrl('/maplibre-gl-worker.mjs')
        const protocol = new pmtiles.Protocol()
        maplibre.addProtocol('pmtiles', protocol.tile)
        protocol.add(new pmtiles.PMTiles(`${window.location.origin}/india-states.pmtiles`))

        const style: StyleSpecification = {
          version: 8,
          sources: {
            'india-states': {
              type: 'vector',
              url: `pmtiles://${window.location.origin}/india-states.pmtiles`,
            },
          },
          layers: [
            { id: 'ocean', type: 'background', paint: { 'background-color': '#081a20' } },
            {
              id: 'state-fill',
              type: 'fill',
              source: 'india-states',
              'source-layer': 'LGD_States',
              paint: { 'fill-color': fillExpression(runs, selectedLayer), 'fill-opacity': 0.82 },
            },
            {
              id: 'state-borders',
              type: 'line',
              source: 'india-states',
              'source-layer': 'LGD_States',
              paint: { 'line-color': '#78b8ab', 'line-width': 0.8, 'line-opacity': 0.58 },
            },
            {
              id: 'selected-state-outline',
              type: 'line',
              source: 'india-states',
              'source-layer': 'LGD_States',
              filter: ['==', ['get', 'STNAME'], selectedAreaName] as FilterSpecification,
              paint: { 'line-color': '#f5d061', 'line-width': 2.4, 'line-opacity': 1 },
            },
          ],
        }

        const createdMap = new maplibre.Map({
          container: mapContainerRef.current,
          style,
          center: [79.1, 22.3],
          zoom: 3.35,
          minZoom: 3,
          maxZoom: 6,
          maxBounds: [[66, 5], [99, 38]],
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          cooperativeGestures: true,
        })
        currentMap = createdMap
        mapRef.current = createdMap
        createdMap.scrollZoom.disable()
        createdMap.on('load', () => {
          if (cancelled) return
          setMapLoaded(true)
          createdMap.on('click', 'state-fill', (event) => {
            const featureName = String(event.features?.[0]?.properties?.STNAME ?? '')
            const area = areaFromFeatureName(featureName)
            if (!area) return
            setSelectedAreaName(area.featureName)
            const coastalState = regionForArea(area)
            if (coastalState) onSelectStateRef.current(coastalState.code)
          })
          createdMap.on('mouseenter', 'state-fill', () => { createdMap.getCanvas().style.cursor = 'pointer' })
          createdMap.on('mouseleave', 'state-fill', () => { createdMap.getCanvas().style.cursor = '' })
        })
        createdMap.on('error', (event) => {
          if (!cancelled && event.error) {
            console.log('[v0] India state map error', event.error)
            setMapError(true)
          }
        })
      } catch (error) {
        if (!cancelled) {
          console.log('[v0] India state map initialization failed', error)
          setMapError(true)
        }
      }
    }

    void initializeMap()
    return () => {
      cancelled = true
      currentMap?.remove()
      mapRef.current = null
    }
    // The map instance is created once; the data and selected-state styles are synchronized after load below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapLoaded) return
    map.setPaintProperty('state-fill', 'fill-color', fillExpression(runs, selectedLayer))
  }, [runs, selectedLayer, mapLoaded])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapLoaded) return
    map.setFilter('selected-state-outline', ['==', ['get', 'STNAME'], selectedAreaName] as FilterSpecification)
    map.once('idle', () => {
      const features = map.querySourceFeatures('india-states', {
        sourceLayer: 'LGD_States',
        filter: ['==', ['get', 'STNAME'], selectedAreaName],
      })
      const coordinates: Array<[number, number]> = []
      const collectCoordinates = (value: unknown) => {
        if (!Array.isArray(value)) return
        if (typeof value[0] === 'number' && typeof value[1] === 'number') {
          coordinates.push([value[0], value[1]])
          return
        }
        value.forEach(collectCoordinates)
      }
      features.forEach((feature) => {
        collectCoordinates((feature.geometry as unknown as { coordinates: unknown }).coordinates)
      })
      if (!coordinates.length) return
      const longitudes = coordinates.map(([longitude]) => longitude)
      const latitudes = coordinates.map(([, latitude]) => latitude)
      map.fitBounds(
        [[Math.min(...longitudes), Math.min(...latitudes)], [Math.max(...longitudes), Math.max(...latitudes)]],
        { padding: 48, maxZoom: 5.4, duration: 500 },
      )
    })
  }, [selectedAreaName, mapLoaded])

  function selectArea(featureName: string) {
    const area = areaFromFeatureName(featureName)
    if (!area) return
    setSelectedAreaName(area.featureName)
    const region = regionForArea(area)
    if (region) onSelectState(region.code)
  }

  return <section className="india-risk-explorer" aria-labelledby="india-risk-heading">
    <div className="india-risk-header">
      <div>
        <span className="india-risk-eyebrow"><span/> INDIA · STATE-LEVEL SIGNAL ATLAS</span>
        <h3 id="india-risk-heading">Weather nationwide, <em>tides on the coast.</em></h3>
        <p>Explore all 28 states and 8 union territories. Weather runs can cover every region; tide forecasts require coastal gauge observations. Only trained, matching runs are forecast signals.</p>
      </div>
      <span className="india-map-source-tag">36 ADMIN AREAS · LGD / 2024</span>
    </div>

    <section className="hazard-alert-board" aria-labelledby="hazard-alert-heading">
      <div className="hazard-alert-board-head"><div><span>ALL-INDIA HAZARD MONITOR</span><h4 id="hazard-alert-heading">Weather &amp; coastal alerts</h4></div><span className="hazard-alert-scope"><i/> 36 STATES &amp; UTs · RESEARCH VIEW</span></div>
      <div className="hazard-alert-grid">{HAZARD_ALERTS.map(({ name, layer, icon: Icon, signal, color }) => {
        const availableRuns = signal ? runs.filter((run) => run.targetColumn === signal && run.forecast.length > 0) : []
        const peak = availableRuns.flatMap((run) => run.forecast.map((point) => ({ ...point, stateCode: run.stateCode }))).sort((a, b) => b.value - a.value)[0]
        const supported = Boolean(signal)
        return <button type="button" key={name} className={`hazard-alert-card hazard-${color}`} onClick={() => setLayerId(layer)} aria-label={`${name}: ${supported ? peak ? `forecast data loaded, peak ${peak.value.toFixed(1)} on ${peak.date}` : 'waiting for a matching model run' : 'not modelled; observations required'}. Select to view map layer.`}>
          <span className="hazard-alert-icon"><Icon size={16}/></span><span className="hazard-alert-copy"><b>{name}</b>{peak ? <small>{peak.value.toFixed(1)} {signal === 'tide_m' ? 'm' : 'mm/day'} · {peak.date}</small> : <small>{supported ? 'No matching forecast run' : 'Needs validated observations'}</small>}</span><span className={`hazard-status ${peak ? 'hazard-status-data' : ''}`}>{peak ? 'MODEL DATA' : supported ? 'NO RUN' : 'DATA NEEDED'}</span>
        </button>
      })}</div>
      <p className="hazard-alert-caveat">Forecast data is shown only where a matching trained run exists. “Data needed” is not a clear-weather signal; this research display is not an official warning service. Check IMD / INCOIS advisories for safety decisions.</p>
    </section>

    <div className="india-layer-tabs" role="group" aria-label="Choose a map signal layer">
      {LAYERS.map(({ id, label, icon: Icon }) => <button
        key={id}
        type="button"
        className={`india-layer-tab ${layerId === id ? 'india-layer-active' : ''} india-layer-${id}`}
        aria-pressed={layerId === id}
        onClick={() => setLayerId(id)}
      ><Icon size={13}/><span>{label}</span></button>)}
    </div>

    <div className="india-risk-layout">
      <div className="india-map-column">
        <div className="india-map-topline"><span>PROJECT SHASTRA PLOT</span><span><i className={mapLoaded ? 'map-ready-dot' : ''}/>{mapLoaded ? 'BOUNDARIES LOADED' : mapError ? 'MAP DATA UNAVAILABLE' : 'LOADING STATE GEOMETRY'}</span></div>
        <div className="india-map-canvas-shell">
          <div className="india-map-grid" aria-hidden="true"/>
          <div ref={mapContainerRef} className="india-map-canvas" role="region" aria-label="Interactive map of India state and union territory boundaries"/>
          {!mapLoaded && !mapError && <div className="india-map-loading" role="status">Loading India state boundaries…</div>}
          {mapError && <div className="india-map-error" role="status">Map tiles could not load. Use the state selector to inspect available records.</div>}
          <span className="india-map-coordinates india-map-coordinate-left">6°N — 37°N</span>
          <span className="india-map-coordinates india-map-coordinate-right">68°E — 97°E</span>
        </div>
        <div className="india-map-legend" aria-label="Five-step relative model signal scale">
          <span><i className="india-legend-low"/> Low</span><span><i className="india-legend-lower-mid"/> Lower-mid</span><span><i className="india-legend-mid"/> Mid</span><span><i className="india-legend-upper-mid"/> Upper-mid</span><span><i className="india-legend-high"/> High</span><span className="india-legend-caption">Dark shades have no matching run · colored values are relative, never official alert thresholds</span>
        </div>
        <section className="india-regional-watch" aria-labelledby="india-regional-watch-heading">
          <div className="india-regional-watch-heading"><div><span>REGIONAL SIGNAL WATCH</span><h4 id="india-regional-watch-heading">Highest modelled peaks</h4></div><ShieldAlert size={15} aria-hidden="true"/></div>
          {selectedLayer.targetColumn ? regionalSignals.length ? <><div className="india-regional-watch-list">{regionalSignals.map(({ state, peak }, index) => <div className="india-regional-watch-row" key={state.code}><span className={`india-signal-rank india-signal-rank-${index + 1}`}>{index + 1}</span><div><b>{state.name}</b><small>{peak.value.toFixed(2)} {selectedLayer.unit} · {peak.date}</small></div><span className={`india-signal-tag india-signal-tag-${index + 1}`}>{index === 0 ? 'HIGHEST' : 'WATCH'}</span></div>)}</div><p>{'Relative ranking among saved ' + (selectedTargetColumn === 'tide_m' ? 'coastal' : 'Indian regional') + ' runs only; not an official alert or hazard threshold.'}</p></> : <p>No evaluated {selectedLayer.label.toLowerCase()} runs are available for regional comparison yet.</p> : <p>{selectedLayer.label} alerts are unavailable because this hazard is not modelled in the current system.</p>}
        </section>
        <div className="india-map-attribution">LGD state boundary layer · 2024 snapshot via BharAtlas · research visualization, not a legal boundary reference.</div>
      </div>

      <aside className="india-risk-detail" aria-live="polite">
        <label className="research-field india-state-select-field">
          <span>SELECT STATE OR UNION TERRITORY</span>
          <select value={selectedArea.featureName} onChange={(event) => selectArea(event.target.value)} aria-label="Select an Indian state or union territory">
            {INDIA_ADMIN_AREAS.map((area) => <option key={area.featureName} value={area.featureName}>{area.label}</option>)}
          </select>
        </label>
        <div className="india-selected-state"><span><MapPin size={13}/> SELECTED REGION</span><h4>{selectedArea.label}</h4><small>{selectedRegion ? `${selectedRegion.coast} · ${selectedRegion.nodes.length} listed regional weather point${selectedRegion.nodes.length === 1 ? '' : 's'}${isCoastalRegion(selectedRegion.code) ? ' · coastal tide gauges are region-specific' : ''}` : 'No regional station is listed'}</small></div>

        {selectedLayer.targetColumn ? selectedPeak ? <div className="india-forecast-readout">
          <span className="india-readout-label">MAX MODELLED {selectedLayer.label.toUpperCase()}</span>
          <b>{selectedPeak.value.toFixed(2)} <small>{selectedLayer.unit}</small></b>
          <span>Peak day · {selectedPeak.date}</span>
          <small>Horizon: {selectedRun?.forecast.length ?? 0} days · model RMSE {selectedRun?.metrics?.rmse ?? 'not reported'}</small>
        </div> : <div className="india-no-run"><span>NO MATCHING MODEL RUN</span><p>{selectedLayer.targetColumn === 'tide_m' && selectedRegion && !isCoastalRegion(selectedRegion.code) ? 'Tide forecasts need coastal tide-gauge observations and are limited to coastal regions. Weather imports and rainfall model runs are available for this state or union territory.' : selectedRegion ? `Import or upload dated ${selectedLayer.label.toLowerCase()} observations for this region, then train a matching model run to populate this layer.` : 'No station is listed for this region.'}</p></div> : <div className="india-no-run india-not-modelled"><span>NOT MODELLED HERE</span><p>{selectedLayer.explanation}</p>{layerId === 'tsunami' && <a href="https://incois.gov.in/" target="_blank" rel="noreferrer">Open INCOIS official source ↗</a>}</div>}

        <div className="india-data-bridge"><div className="india-bridge-icon"><Orbit size={15}/></div><div><b>Sky, sea &amp; tradition — separate signals</b><p>NASA JPL angles and lunar phase describe celestial geometry; tide gauges measure local water levels. Lunar cycles help explain spring-tide timing, while coast shape and weather govern local impacts. Purāṇic or pañcāṅga notes can be recorded as cultural context, not treated as validated forecast evidence. Planet images are visual references, never training data.</p></div></div>
      </aside>
    </div>

    <div className="india-risk-method-note"><ShieldAlert size={14}/><span>Decision support only. The current model forecasts daily rainfall or tide height for 3–14 days; it does not issue seasonal outlooks, flood warnings, cyclone tracks, or tsunami alerts.</span></div>
  </section>
}
