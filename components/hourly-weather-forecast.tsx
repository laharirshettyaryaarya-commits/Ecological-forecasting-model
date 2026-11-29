'use client'

import { useState, type FormEvent } from 'react'
import { ArrowUpRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSun, LoaderCircle, MapPin, Search, Sun } from 'lucide-react'

type Hour = {
  time: string
  temperature: number | null
  humidity: number | null
  windSpeed: number | null
  windDirection: number | null
  precipitationChance: number | null
  weatherCode: number | null
}
type Forecast = { location: string; searchedLocation: string; usedCityFallback: boolean; timezone: string; rows: Hour[]; source: string; updatedAt: string }
type GeocodingResult = { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone?: string }
type GeocodingResponse = { results?: GeocodingResult[] }
type HourlyResponse = { hourly?: { time?: string[]; temperature_2m?: number[]; relative_humidity_2m?: number[]; wind_speed_10m?: number[]; wind_direction_10m?: number[]; precipitation_probability?: number[]; weather_code?: number[] } }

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

export default function HourlyWeatherForecast() {
  const [location, setLocation] = useState('Jalahalli West, Bengaluru')
  const [forecast, setForecast] = useState<Forecast | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function loadForecast(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const searchQueries = [...new Set([location.trim(), location.split(',').at(-1)?.trim() ?? location.trim()])]
      let place: GeocodingResult | undefined
      let usedCityFallback = false
      for (const searchQuery of searchQueries) {
        const geocodingUrl = new URL('https://geocoding-api.open-meteo.com/v1/search')
        geocodingUrl.search = new URLSearchParams({ name: searchQuery, count: '1', language: 'en', format: 'json' }).toString()
        const geocodingResponse = await fetch(geocodingUrl)
        if (!geocodingResponse.ok) throw new Error('Location search is temporarily unavailable. Try again shortly.')
        const geocoding = await geocodingResponse.json() as GeocodingResponse
        place = geocoding.results?.[0]
        if (place) {
          usedCityFallback = searchQuery !== location.trim()
          break
        }
      }
      if (!place) throw new Error('No matching location found. Try a nearby city or district.')

      const timezone = place.timezone || 'UTC'
      const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast')
      forecastUrl.search = new URLSearchParams({
        latitude: String(place.latitude), longitude: String(place.longitude), timezone, forecast_days: '2', wind_speed_unit: 'mph',
        hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation_probability,weather_code',
      }).toString()
      const forecastResponse = await fetch(forecastUrl)
      if (!forecastResponse.ok) throw new Error('Hourly weather data is temporarily unavailable. Try again shortly.')
      const data = await forecastResponse.json() as HourlyResponse
      if (!data.hourly?.time?.length) throw new Error('The forecast provider returned no hourly observations.')

      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date())
      const now = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
      const localHour = `${now.year}-${now.month}-${now.day}T${now.hour}:00`
      const firstIndex = Math.max(0, data.hourly.time.findIndex((time) => time >= localHour))
      const rows = data.hourly.time.slice(firstIndex, firstIndex + 12).map((time, index) => ({
        time,
        temperature: data.hourly?.temperature_2m?.[firstIndex + index] ?? null,
        humidity: data.hourly?.relative_humidity_2m?.[firstIndex + index] ?? null,
        windSpeed: data.hourly?.wind_speed_10m?.[firstIndex + index] ?? null,
        windDirection: data.hourly?.wind_direction_10m?.[firstIndex + index] ?? null,
        precipitationChance: data.hourly?.precipitation_probability?.[firstIndex + index] ?? null,
        weatherCode: data.hourly?.weather_code?.[firstIndex + index] ?? null,
      }))
      setForecast({
        location: [place.name, place.admin1, place.country].filter(Boolean).join(', '),
        searchedLocation: location.trim(), usedCityFallback, timezone, rows, source: 'Open-Meteo', updatedAt: new Date().toISOString(),
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load the forecast.')
      setForecast(null)
    } finally {
      setLoading(false)
    }
  }

  return <div className="hourly-forecast-card">
    <div className="hourly-forecast-heading">
      <div><span className="research-eyebrow">LIVE HOURLY WEATHER · LOCAL TIME</span><h3>Tonight, hour by hour</h3><p>Check the next 12 hours for any city or neighborhood.</p></div>
      <span className="hourly-live-mark"><i/> HOURLY</span>
    </div>
    <form className="hourly-search" onSubmit={loadForecast}>
      <label htmlFor="hourly-location"><MapPin size={15} aria-hidden="true"/><span className="sr-only">City or neighborhood</span></label>
      <input id="hourly-location" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={120} placeholder="City or neighborhood" required/>
      <button type="submit" disabled={loading || location.trim().length < 2}>
        {loading ? <LoaderCircle size={15} className="spin"/> : <Search size={15}/>}<span>{loading ? 'Loading' : 'Get forecast'}</span>
      </button>
    </form>

    {error && <p className="hourly-forecast-error" role="alert">{error}</p>}
    {!forecast && !error && <div className="hourly-forecast-empty"><CloudSun size={20}/><span>Enter a location to see its latest hourly outlook.</span></div>}
    {forecast && <>
      <div className="hourly-location-line"><MapPin size={14}/><b>{forecast.location}</b><span>{forecast.timezone.replaceAll('_', ' ')}</span></div>
      {forecast.usedCityFallback && <p className="hourly-forecast-caveat">Neighborhood not available in the weather geocoder; showing city-level guidance for {forecast.location}.</p>}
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
              <td>{hour.windSpeed === null ? '—' : `${Math.round(hour.windSpeed)} mph ${compass(hour.windDirection)}`}</td>
              <td>{hour.precipitationChance === null ? '—' : `${Math.round(hour.precipitationChance)}%`}</td>
            </tr>
          })}</tbody>
        </table>
      </div>
      <div className="hourly-forecast-footnote"><span>{forecast.rows.length} hourly outlook points · refreshed {new Date(forecast.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Source: Open-Meteo <ArrowUpRight size={12}/></a></div>
      <p className="hourly-forecast-caveat">Weather model guidance can change and may not reflect conditions at your exact address. Not an official warning.</p>
    </>}
  </div>
}
