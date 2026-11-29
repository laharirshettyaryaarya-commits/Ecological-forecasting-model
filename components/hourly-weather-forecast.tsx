'use client'

import { useState, type FormEvent } from 'react'
import { ArrowUpRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSun, Compass, LoaderCircle, LocateFixed, MapPin, Search, ShieldAlert, Snowflake, Sun, Waves, Wind } from 'lucide-react'

type Hour = {
  time: string
  temperature: number | null
  humidity: number | null
  windSpeed: number | null
  windDirection: number | null
  precipitationChance: number | null
  weatherCode: number | null
}
type Daily = { date: string; rain: number | null; rainChance: number | null; gust: number | null; snowfall: number | null; weatherCode: number | null }
type CelestialContext = { lunarPhase?: { phase: string; illuminationPct: number } | null; planets?: Array<{ name: string; dailyMotionDeg: number | null }> }
type Forecast = { location: string; timezone: string; rows: Hour[]; days: Daily[]; waveHeight: number | null; celestial: CelestialContext | null; updatedAt: string }
type GeocodingResult = { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone?: string }
type GeocodingResponse = { results?: GeocodingResult[] }
type WeatherResponse = { hourly?: { time?: string[]; temperature_2m?: number[]; relative_humidity_2m?: number[]; wind_speed_10m?: number[]; wind_direction_10m?: number[]; precipitation_probability?: number[]; weather_code?: number[] }; daily?: { time?: string[]; precipitation_sum?: number[]; precipitation_probability_max?: number[]; wind_gusts_10m_max?: number[]; snowfall_sum?: number[]; weather_code?: number[] } }
type MarineResponse = { hourly?: { wave_height?: number[] } }

function describeWeather(code: number | null) {
  if (code === null) return { label: 'Conditions unavailable', Icon: Cloud }
  if (code === 0) return { label: 'Clear sky', Icon: Sun }
  if (code === 1) return { label: 'Mainly clear', Icon: CloudSun }
  if (code === 2) return { label: 'Partly cloudy', Icon: CloudSun }
  if (code === 3) return { label: 'Overcast', Icon: Cloud }
  if ([45, 48].includes(code)) return { label: 'Fog', Icon: CloudFog }
  if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Drizzle', Icon: CloudDrizzle }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Rain showers', Icon: CloudRain }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snow', Icon: Cloud }
  if ([95, 96, 99].includes(code)) return { label: 'Thunderstorm', Icon: CloudLightning }
  return { label: 'Variable clouds', Icon: CloudSun }
}

function compass(degrees: number | null) {
  if (degrees === null) return '—'
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(degrees / 45) % 8]
}

function formatHour(value: string) {
  return new Intl.DateTimeFormat('en', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).format(new Date(`${value}:00Z`))
}

function isThunderstorm(code: number | null) {
  return code !== null && [95, 96, 99].includes(code)
}

export default function HourlyWeatherForecast() {
  const [location, setLocation] = useState('')
  const [forecast, setForecast] = useState<Forecast | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function loadAtCoordinates(latitude: number, longitude: number, fallbackName: string) {
    const reverseUrl = new URL('https://geocoding-api.open-meteo.com/v1/reverse')
    reverseUrl.search = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude), language: 'en', format: 'json' }).toString()
    const reverseResponse = await fetch(reverseUrl)
    const reverse = reverseResponse.ok ? await reverseResponse.json() as GeocodingResponse : {}
    const place = reverse.results?.[0] ?? { name: fallbackName, latitude, longitude, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }
    await loadPlace(place)
  }

  async function loadPlace(place: GeocodingResult) {
    const timezone = place.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    const params = new URLSearchParams({
      latitude: String(place.latitude), longitude: String(place.longitude), timezone, forecast_days: '7', wind_speed_unit: 'kmh',
      hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation_probability,weather_code',
      daily: 'precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,snowfall_sum,weather_code',
    })
    const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast')
    weatherUrl.search = params.toString()
    const marineUrl = new URL('https://marine-api.open-meteo.com/v1/marine')
    marineUrl.search = new URLSearchParams({ latitude: String(place.latitude), longitude: String(place.longitude), timezone, forecast_days: '2', hourly: 'wave_height' }).toString()
    const date = new Date().toISOString().slice(0, 10)
    const [weatherResponse, marineResponse, skyResponse] = await Promise.all([
      fetch(weatherUrl), fetch(marineUrl).catch(() => null), fetch(`/api/ephemeris?date=${date}`).catch(() => null),
    ])
    if (!weatherResponse.ok) throw new Error('Live weather guidance is temporarily unavailable. Try again shortly.')
    const weather = await weatherResponse.json() as WeatherResponse
    if (!weather.hourly?.time?.length || !weather.daily?.time?.length) throw new Error('The forecast provider returned incomplete weather data.')
    const marine = marineResponse?.ok ? await marineResponse.json() as MarineResponse : null
    const celestial = skyResponse?.ok ? await skyResponse.json() as CelestialContext : null
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date())
    const now = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
    const localHour = `${now.year}-${now.month}-${now.day}T${now.hour}:00`
    const firstIndex = Math.max(0, weather.hourly.time.findIndex((time) => time >= localHour))
    const rows = weather.hourly.time.slice(firstIndex, firstIndex + 12).map((time, index) => ({
      time,
      temperature: weather.hourly?.temperature_2m?.[firstIndex + index] ?? null,
      humidity: weather.hourly?.relative_humidity_2m?.[firstIndex + index] ?? null,
      windSpeed: weather.hourly?.wind_speed_10m?.[firstIndex + index] ?? null,
      windDirection: weather.hourly?.wind_direction_10m?.[firstIndex + index] ?? null,
      precipitationChance: weather.hourly?.precipitation_probability?.[firstIndex + index] ?? null,
      weatherCode: weather.hourly?.weather_code?.[firstIndex + index] ?? null,
    }))
    const days = weather.daily.time.map((day, index) => ({
      date: day,
      rain: weather.daily?.precipitation_sum?.[index] ?? null,
      rainChance: weather.daily?.precipitation_probability_max?.[index] ?? null,
      gust: weather.daily?.wind_gusts_10m_max?.[index] ?? null,
      snowfall: weather.daily?.snowfall_sum?.[index] ?? null,
      weatherCode: weather.daily?.weather_code?.[index] ?? null,
    }))
    setForecast({
      location: [place.name, place.admin1, place.country].filter(Boolean).join(', '), timezone, rows, days,
      waveHeight: marine?.hourly?.wave_height?.find((value) => Number.isFinite(value)) ?? null,
      celestial, updatedAt: new Date().toISOString(),
    })
  }

  async function loadForecast(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const queries = [...new Set([location.trim(), location.split(',').at(-1)?.trim() ?? location.trim()])]
      let place: GeocodingResult | undefined
      for (const query of queries) {
        const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
        url.search = new URLSearchParams({ name: query, count: '1', language: 'en', format: 'json' }).toString()
        const response = await fetch(url)
        if (!response.ok) throw new Error('Location search is temporarily unavailable. Try again shortly.')
        place = (await response.json() as GeocodingResponse).results?.[0]
        if (place) break
      }
      if (!place) throw new Error('No matching location found. Try a nearby city or district.')
      await loadPlace(place)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load the forecast.')
      setForecast(null)
    } finally {
      setLoading(false)
    }
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError('This browser does not support location services. Search for a city instead.')
      return
    }
    setLoading(true)
    setError('')
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        setLocation(`${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}`)
        await loadAtCoordinates(coords.latitude, coords.longitude, 'Current location')
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Unable to load weather for your location.')
        setForecast(null)
      } finally {
        setLoading(false)
      }
    }, (reason) => {
      setError(reason.code === reason.PERMISSION_DENIED ? 'Location permission was denied. Search for a city to continue.' : 'Your current location could not be determined. Search for a city instead.')
      setLoading(false)
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 })
  }

  const alerts = forecast?.days.flatMap((day) => {
    const date = new Date(`${day.date}T12:00:00`)
    const label = new Intl.DateTimeFormat('en', { timeZone: forecast.timezone, weekday: 'short', month: 'short', day: 'numeric' }).format(date)
    const items = []
    if (day.rain !== null && day.rain >= 50) items.push({ kind: 'rain', title: 'Heavy rain · flood-awareness watch', detail: `${day.rain.toFixed(1)} mm forecast · ${label} · flood probability is not modelled`, Icon: CloudRain })
    if (day.gust !== null && day.gust >= 60) items.push({ kind: 'wind', title: 'Strong gust screening', detail: `${Math.round(day.gust)} km/h gusts · ${label}`, Icon: Wind })
    if (day.snowfall !== null && day.snowfall >= 10) items.push({ kind: 'snow', title: 'Heavy snowfall screening', detail: `${day.snowfall.toFixed(1)} cm forecast · ${label}`, Icon: Snowflake })
    if (isThunderstorm(day.weatherCode)) items.push({ kind: 'storm', title: 'Thunderstorm signal', detail: `Thunderstorm conditions in model · ${label}`, Icon: CloudLightning })
    if (day.rainChance !== null && day.rainChance >= 70 && day.rain !== null && day.rain < 50) items.push({ kind: 'rain', title: 'Rain likely', detail: `${Math.round(day.rainChance)}% daily chance · ${label}`, Icon: CloudRain })
    return items
  }) ?? []

  return <div className="hourly-forecast-card">
    <div className="hourly-forecast-heading">
      <div><span className="research-eyebrow">LIVE WEATHER MODEL · LOCATION-AWARE</span><h3>Regional conditions &amp; hazard watch</h3><p>Use device location or search a city for the 7-day model outlook.</p></div>
      <span className="hourly-live-mark"><i/> LIVE MODEL</span>
    </div>
    <div className="hourly-search-row">
      <form className="hourly-search" onSubmit={loadForecast}>
        <label htmlFor="hourly-location"><MapPin size={15} aria-hidden="true"/><span className="sr-only">City or neighborhood</span></label>
        <input id="hourly-location" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={120} placeholder="City, district or neighborhood" required/>
        <button type="submit" disabled={loading || location.trim().length < 2}>
          {loading ? <LoaderCircle size={15} className="spin"/> : <Search size={15}/>}<span>{loading ? 'Loading' : 'Get forecast'}</span>
        </button>
      </form>
      <button className="hourly-location-button" type="button" onClick={useCurrentLocation} disabled={loading} aria-label="Use my current location">
        {loading ? <LoaderCircle size={15} className="spin"/> : <LocateFixed size={15}/>}<span>Use my location</span>
      </button>
    </div>

    {error && <p className="hourly-forecast-error" role="alert">{error}</p>}
    {!forecast && !error && <div className="hourly-forecast-empty"><CloudSun size={20}/><span>Allow location access or search for a place to load live weather guidance.</span></div>}
    {forecast && <>
      <div className="hourly-location-line"><MapPin size={14}/><b>{forecast.location}</b><span>{forecast.timezone.replaceAll('_', ' ')}</span></div>
      <section className="hazard-watch" aria-labelledby="hazard-watch-title">
        <div className="hazard-watch-heading"><div><span className="research-eyebrow">NEXT 7 DAYS · MODEL-BASED SCREENING</span><h4 id="hazard-watch-title">Weather alerts to watch</h4></div><ShieldAlert size={17} aria-hidden="true"/></div>
        {alerts.length ? <div className="hazard-alert-list">{alerts.map((alert, index) => <div className={`hazard-alert hazard-${alert.kind}`} key={`${alert.kind}-${alert.detail}-${index}`}><alert.Icon size={16} aria-hidden="true"/><span><b>{alert.title}</b><small>{alert.detail}</small></span></div>)}</div> : <p className="hazard-clear">No heavy-rain, snowfall, strong-gust, or thunderstorm screening signals in this model window.</p>}
        <p className="hourly-forecast-caveat">Initial screens use ≥10 cm/day snowfall and ≥50 mm/day rainfall; these are research indicators, not locally calibrated or official warnings. Flood probability is not forecast—heavy rain is shown only as a flood-awareness cue. Follow local authorities for official alerts.</p>
      </section>
      <div className="forecast-context-grid" aria-label="Ocean and sky context">
        <div className="forecast-context-card"><Waves size={15}/><span><b>Ocean context</b><small>{forecast.waveHeight === null ? 'Wave model unavailable for this location' : `Significant wave height ${forecast.waveHeight.toFixed(1)} m`}</small><small>Waves are not tide, storm surge, or tsunami forecasts.</small></span></div>
        <div className="forecast-context-card"><Compass size={15}/><span><b>Sky context · JPL Horizons</b><small>{forecast.celestial?.lunarPhase ? `${forecast.celestial.lunarPhase.phase} · ${Math.round(forecast.celestial.lunarPhase.illuminationPct)}% illuminated` : 'Lunar ephemeris unavailable'}</small><small>{forecast.celestial?.planets?.filter((planet) => planet.dailyMotionDeg !== null).length ?? 0} planetary motion values available · context only, not a weather predictor.</small></span></div>
      </div>
      <div className="hourly-table-scroll">
        <table className="hourly-weather-table">
          <thead><tr><th scope="col">TIME</th><th scope="col">CONDITION</th><th scope="col">TEMP</th><th scope="col">HUMIDITY</th><th scope="col">WIND</th><th scope="col">RAIN CHANCE</th></tr></thead>
          <tbody>{forecast.rows.map((hour) => {
            const { label, Icon } = describeWeather(hour.weatherCode)
            return <tr key={hour.time}>
              <td className="hourly-time">{formatHour(hour.time)}</td>
              <td><span className="hourly-condition"><Icon size={16} aria-hidden="true"/>{label}</span></td>
              <td className="hourly-temp">{hour.temperature === null ? '—' : `${Math.round(hour.temperature)}°C`}</td>
              <td>{hour.humidity === null ? '—' : `${Math.round(hour.humidity)}%`}</td>
              <td>{hour.windSpeed === null ? '—' : `${Math.round(hour.windSpeed)} km/h ${compass(hour.windDirection)}`}</td>
              <td>{hour.precipitationChance === null ? '—' : `${Math.round(hour.precipitationChance)}%`}</td>
            </tr>
          })}</tbody>
        </table>
      </div>
      <div className="hourly-forecast-footnote"><span>{forecast.rows.length} hourly points · refreshed {new Date(forecast.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather source: Open-Meteo <ArrowUpRight size={12}/></a></div>
      <p className="hourly-forecast-caveat">Model guidance can change and may not reflect conditions at your exact address. For official alerts, follow local authorities; tsunami advisories for India: <a href="https://incois.gov.in/" target="_blank" rel="noreferrer">INCOIS</a>.</p>
    </>}
  </div>
}
