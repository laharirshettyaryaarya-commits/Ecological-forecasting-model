import { randomUUID } from 'node:crypto'
import { and, desc, eq, inArray } from 'drizzle-orm'
import * as tf from '@tensorflow/tfjs'
import { get } from '@vercel/blob'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { kalaDatasets, kalaModelRuns } from '@/lib/db/schema'
import { canonicalHeader, numericValue, parseCsv, parseObservationDate } from '@/lib/kala/csv'
import { fetchPlanetarySeries } from '@/lib/kala/ephemeris'
import { INDIAN_REGIONS, isCoastalStation, SHARED_USER_ID, SHARED_WORKSPACE_ID } from '@/lib/kala/regions'
import { isSameOriginRequest } from '@/lib/kala/request-origin'

export const runtime = 'nodejs'
export const maxDuration = 60

type RecordRow = { date: string; location: string; latitude?: number; longitude?: number; values: Record<string, number>; counts: Record<string, number> }
type Sample = { date: string; location: string; values: number[]; target: number }
type ForecastPoint = { date: string; value: number; lower: number; upper: number }

const targetOptions = new Set(['precipitation_mm', 'temperature_c', 'humidity_pct', 'tide_m', 'sst_c', 'soil_moisture_pct'])
const temporalFeatures = ['temperature_c', 'humidity_pct', 'tide_m', 'sst_c', 'soil_moisture_pct', 'yield_t_ha']
const TRAINING_SEED = 42
const celestialPattern = /^(sun|moon|mercury|venus|mars|jupiter|saturn|uranus|neptune|rahu|ketu)_(longitude|latitude|distance|phase|elongation)/

function haversine(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const radians = (degrees: number) => degrees * Math.PI / 180
  const lat = radians(b.latitude - a.latitude)
  const lon = radians(b.longitude - a.longitude)
  const value = Math.sin(lat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(lon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
}

function dayOfYear(date: string) {
  const current = new Date(`${date}T00:00:00Z`)
  const start = Date.UTC(current.getUTCFullYear(), 0, 0)
  return Math.floor((current.getTime() - start) / 86400000)
}

function addDays(date: string, amount: number) {
  const next = new Date(`${date}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + amount)
  return next.toISOString().slice(0, 10)
}

function longitudeFeatures(values: Record<string, number>) {
  const features: Record<string, number> = {}
  for (const [key, value] of Object.entries(values)) {
    if (!celestialPattern.test(key)) continue
    if (key.endsWith('_longitude_deg') || key.endsWith('_longitude')) {
      const radians = value * Math.PI / 180
      features[`${key}_sin`] = Math.sin(radians)
      features[`${key}_cos`] = Math.cos(radians)
    } else features[key] = value
  }
  return features
}

function selectedFeatures(celestialKeys: string[]) {
  return [
    'target_lag_1', 'target_lag_3', 'target_lag_7', 'target_rolling_7', 'neighbor_target_lag_1',
    'temperature_c', 'humidity_pct', 'tide_m', 'sst_c', 'soil_moisture_pct', 'season_sin', 'season_cos', ...celestialKeys,
  ]
}

function makeFeatures(
  rows: RecordRow[], index: number, allRowsByDate: Map<string, Map<string, RecordRow>>, neighbors: string[], targetColumn: string,
) {
  const row = rows[index]
  const previous = rows[index - 1]
  const lag3 = rows[Math.max(0, index - 3)]
  const lag7 = rows[Math.max(0, index - 7)]
  const recent = rows.slice(Math.max(0, index - 7), index).map((entry) => entry.values[targetColumn]).filter(Number.isFinite)
  const sameDate = allRowsByDate.get(previous.date)
  const neighborValues = neighbors.map((name) => sameDate?.get(name)?.values[targetColumn]).filter((value): value is number => Number.isFinite(value))
  const features: Record<string, number> = {
    target_lag_1: previous.values[targetColumn],
    target_lag_3: lag3.values[targetColumn],
    target_lag_7: lag7.values[targetColumn],
    target_rolling_7: recent.reduce((sum, value) => sum + value, 0) / Math.max(1, recent.length),
    neighbor_target_lag_1: neighborValues.length ? neighborValues.reduce((sum, value) => sum + value, 0) / neighborValues.length : previous.values[targetColumn],
    season_sin: Math.sin(2 * Math.PI * dayOfYear(row.date) / 365.25),
    season_cos: Math.cos(2 * Math.PI * dayOfYear(row.date) / 365.25),
  }
  for (const key of temporalFeatures) features[key] = previous.values[key] ?? 0
  Object.assign(features, longitudeFeatures(previous.values))
  return features
}

function buildSamples(records: RecordRow[], targetColumn: string, stateCode: string) {
  const byLocation = new Map<string, RecordRow[]>()
  for (const row of records) {
    const group = byLocation.get(row.location) ?? []
    group.push(row)
    byLocation.set(row.location, group)
  }
  for (const rows of byLocation.values()) rows.sort((a, b) => a.date.localeCompare(b.date))

  const locations = [...byLocation.keys()]
  const region = INDIAN_REGIONS.find((state) => state.code === stateCode)
  const positions = new Map(locations.map((name) => {
    const fromData = records.find((row) => row.location === name && row.latitude !== undefined && row.longitude !== undefined)
    const fromCatalog = region?.nodes.find((node) => node.name.toLowerCase() === name.toLowerCase())
    const fallback = region?.nodes[0]
    return [name, fromData?.latitude !== undefined && fromData.longitude !== undefined
      ? { latitude: fromData.latitude, longitude: fromData.longitude }
      : { latitude: fromCatalog?.latitude ?? fallback?.latitude ?? 0, longitude: fromCatalog?.longitude ?? fallback?.longitude ?? 0 }]
  }))
  const graph = new Map<string, string[]>()
  for (const location of locations) {
    const point = positions.get(location)!
    const connected = locations.filter((candidate) => candidate === location || haversine(point, positions.get(candidate)!) <= 450)
    graph.set(location, connected.length ? connected : [location])
  }

  const allRowsByDate = new Map<string, Map<string, RecordRow>>()
  for (const row of records) {
    const day = allRowsByDate.get(row.date) ?? new Map<string, RecordRow>()
    day.set(row.location, row)
    allRowsByDate.set(row.date, day)
  }

  const celestialKeys = [...new Set(records.flatMap((row) => Object.keys(longitudeFeatures(row.values))))]
  const featureNames = selectedFeatures(celestialKeys)
  const orderedSamples: Sample[] = []
  for (const [location, rows] of byLocation) {
    for (let index = 7; index < rows.length; index += 1) {
      const target = rows[index].values[targetColumn]
      if (!Number.isFinite(target)) continue
      const features = makeFeatures(rows, index, allRowsByDate, graph.get(location) ?? [location], targetColumn)
      orderedSamples.push({ date: rows[index].date, location, values: featureNames.map((name) => features[name] ?? 0), target })
    }
  }
  orderedSamples.sort((a, b) => a.date.localeCompare(b.date) || a.location.localeCompare(b.location))
  return { byLocation, graph, positions, samples: orderedSamples, featureNames }
}

function standardize(train: number[][], all: number[][]) {
  const means = train[0].map((_, column) => train.reduce((sum, row) => sum + row[column], 0) / train.length)
  const scales = means.map((mean, column) => Math.max(1e-8, Math.sqrt(train.reduce((sum, row) => sum + (row[column] - mean) ** 2, 0) / train.length)))
  return { means, scales, rows: all.map((row) => row.map((value, index) => (value - means[index]) / scales[index])) }
}

async function fitNetwork(features: number[][], targets: number[], split: number, seed = TRAINING_SEED) {
  const xTrainRaw = features.slice(0, split)
  const xAll = features
  const yTrainRaw = targets.slice(0, split)
  const targetMean = yTrainRaw.reduce((sum, value) => sum + value, 0) / yTrainRaw.length
  const targetScale = Math.max(1e-8, Math.sqrt(yTrainRaw.reduce((sum, value) => sum + (value - targetMean) ** 2, 0) / yTrainRaw.length))
  const normalizedX = standardize(xTrainRaw, xAll)
  const normalizedY = targets.map((value) => [(value - targetMean) / targetScale])
  await tf.ready()
  await tf.setBackend('cpu')
  const model = tf.sequential({ layers: [
    tf.layers.dense({ inputShape: [features[0].length], units: 32, activation: 'relu', kernelInitializer: tf.initializers.glorotUniform({ seed }) }),
    tf.layers.dense({ units: 16, activation: 'relu', kernelInitializer: tf.initializers.glorotUniform({ seed: seed + 1 }) }),
    tf.layers.dense({ units: 1, activation: 'linear', kernelInitializer: tf.initializers.glorotUniform({ seed: seed + 2 }) }),
  ] })
  model.compile({ optimizer: tf.train.adam(0.01), loss: 'meanSquaredError' })
  const xTensor = tf.tensor2d(normalizedX.rows.slice(0, split))
  const yTensor = tf.tensor2d(normalizedY.slice(0, split))
  await model.fit(xTensor, yTensor, { epochs: 12, batchSize: Math.min(256, split), shuffle: false, verbose: 0 })
  xTensor.dispose()
  yTensor.dispose()
  const allTensor = tf.tensor2d(normalizedX.rows)
  const predictionTensor = model.predict(allTensor) as tf.Tensor
  const normalizedPredictions = await predictionTensor.array() as number[][]
  predictionTensor.dispose()
  allTensor.dispose()
  return { model, normalizedX, targetMean, targetScale, predictions: normalizedPredictions.map(([value]) => value * targetScale + targetMean) }
}

function combineDatasets(files: Array<{ dataset: typeof kalaDatasets.$inferSelect; csv: string }>, targetColumn: string) {
  const records = new Map<string, RecordRow>()
  for (const { dataset, csv } of files) {
    const document = parseCsv(csv)
    const normalizedHeaders = document.headers.map(canonicalHeader)
    const dateIndex = normalizedHeaders.indexOf('date')
    if (dateIndex < 0) continue
    const locationIndex = normalizedHeaders.indexOf('location')
    const latitudeIndex = normalizedHeaders.indexOf('latitude')
    const longitudeIndex = normalizedHeaders.indexOf('longitude')
    for (const sourceRow of document.rows) {
      const date = parseObservationDate(sourceRow[dateIndex] ?? '')
      if (!date) continue
      const location = (locationIndex >= 0 ? sourceRow[locationIndex] : '')?.trim() || dataset.regionName
      const locationKey = location.trim().replace(/\s+/g, ' ')
      const key = `${date}|${locationKey.toLowerCase()}`
      const row = records.get(key) ?? { date, location: locationKey, values: {}, counts: {} }
      const lat = numericValue(latitudeIndex >= 0 ? sourceRow[latitudeIndex] : undefined)
      const lon = numericValue(longitudeIndex >= 0 ? sourceRow[longitudeIndex] : undefined)
      if (lat !== null && lon !== null) { row.latitude = lat; row.longitude = lon }
      for (let index = 0; index < normalizedHeaders.length; index += 1) {
        const column = normalizedHeaders[index]
        if (['date', 'location', 'latitude', 'longitude', 'source'].includes(column)) continue
        const value = numericValue(sourceRow[index])
        if (value === null) continue
        if (column === 'tide_m') row.values[column] = Math.max(row.values[column] ?? Number.NEGATIVE_INFINITY, value)
        else if (column === 'precipitation_mm' && dataset.category === 'weather') row.values[column] = (row.values[column] ?? 0) + value
        else {
          row.values[column] = (row.values[column] ?? 0) + value
          row.counts[column] = (row.counts[column] ?? 0) + 1
        }
      }
      records.set(key, row)
    }
  }
  const result = [...records.values()].map((row) => {
    for (const [key, count] of Object.entries(row.counts)) row.values[key] /= count
    return row
  }).filter((row) => Number.isFinite(row.values[targetColumn]))
  return result.sort((a, b) => a.date.localeCompare(b.date) || a.location.localeCompare(b.location))
}

function forecastNetwork(
  model: tf.LayersModel, normalized: ReturnType<typeof standardize>, targetMean: number, targetScale: number,
  rowsByLocation: Map<string, RecordRow[]>, graph: Map<string, string[]>, featureNames: string[], targetColumn: string,
  days: number, planetarySeries: Map<string, number[]> | null, startDate: string,
) {
  const history = new Map([...rowsByLocation].map(([location, rows]) => [location, rows.map((row) => row.values[targetColumn])]))
  const currentRows = new Map([...rowsByLocation].map(([location, rows]) => [location, rows[rows.length - 1]]))
  const forecast: ForecastPoint[] = []
  for (let day = 0; day < days; day += 1) {
    const date = addDays(startDate, day + 1)
    const predictions = new Map<string, number>()
    for (const [location, previous] of currentRows) {
      const targets = history.get(location) ?? []
      const last = (offset: number) => targets[Math.max(0, targets.length - offset)] ?? targets[targets.length - 1] ?? 0
      const neighbors = graph.get(location) ?? [location]
      const neighborValues = neighbors.map((name) => {
        const generated = history.get(name) ?? []
        return generated[generated.length - 1] ?? 0
      })
      const doy = dayOfYear(date)
      const features: Record<string, number> = {
        target_lag_1: targets[targets.length - 1] ?? 0,
        target_lag_3: last(3),
        target_lag_7: last(7),
        target_rolling_7: targets.slice(-7).reduce((sum, value) => sum + value, 0) / Math.max(1, Math.min(7, targets.length)),
        neighbor_target_lag_1: neighborValues.reduce((sum, value) => sum + value, 0) / Math.max(1, neighborValues.length),
        season_sin: Math.sin(2 * Math.PI * doy / 365.25), season_cos: Math.cos(2 * Math.PI * doy / 365.25),
      }
      for (const key of temporalFeatures) features[key] = previous.values[key] ?? 0
      for (const [key, values] of planetarySeries ?? []) {
        const value = values[Math.min(day, values.length - 1)]
        if (value !== undefined) Object.assign(features, longitudeFeatures({ [`${key}_longitude_deg`]: value }))
      }
      const normalizedVector = featureNames.map((name, index) => ((features[name] ?? 0) - normalized.means[index]) / normalized.scales[index])
      const input = tf.tensor2d([normalizedVector])
      const output = model.predict(input) as tf.Tensor
      const prediction = (output.dataSync()[0] ?? 0) * targetScale + targetMean
      input.dispose()
      output.dispose()
      predictions.set(location, targetColumn === 'precipitation_mm' ? Math.max(0, prediction) : prediction)
    }
    for (const [location, prediction] of predictions) history.get(location)?.push(prediction)
    const values = [...predictions.values()]
    const mean = values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1)
    forecast.push({ date, value: mean, lower: mean, upper: mean })
  }
  return forecast
}

export async function GET() {
  try {
    const runs = await db.select({ id: kalaModelRuns.id, stateCode: kalaModelRuns.stateCode, regionName: kalaModelRuns.regionName, targetColumn: kalaModelRuns.targetColumn, metrics: kalaModelRuns.metrics, ablation: kalaModelRuns.ablation, forecast: kalaModelRuns.forecast, modelConfig: kalaModelRuns.modelConfig, createdAt: kalaModelRuns.createdAt })
      .from(kalaModelRuns).where(and(eq(kalaModelRuns.workspaceId, SHARED_WORKSPACE_ID), eq(kalaModelRuns.userId, SHARED_USER_ID))).orderBy(desc(kalaModelRuns.createdAt)).limit(20)
    return NextResponse.json({ runs }, { headers: { 'Cache-Control': 'no-store, max-age=0' } })
  } catch {
    return NextResponse.json({ error: 'Forecast history is temporarily unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 })
  try {
    const body = await request.json() as { datasetIds?: string[]; stateCode?: string; regionName?: string; targetColumn?: string; forecastDays?: number; includeCelestial?: boolean }
    const ids = Array.isArray(body.datasetIds) ? [...new Set(body.datasetIds)].slice(0, 10) : []
    const state = INDIAN_REGIONS.find((entry) => entry.code === body.stateCode)
    const targetColumn = String(body.targetColumn ?? '')
    const forecastDays = Number(body.forecastDays ?? 7)
    if (!state || !ids.length || ids.some((id) => !/^[0-9a-f-]{36}$/i.test(id)) || !targetOptions.has(targetColumn) || !Number.isInteger(forecastDays) || forecastDays < 3 || forecastDays > 14) {
      return NextResponse.json({ error: 'Choose an Indian state or union territory, at least one dataset, a supported target, and a 3–14 day horizon.' }, { status: 400 })
    }
    const datasets = await db.select().from(kalaDatasets).where(and(inArray(kalaDatasets.id, ids), eq(kalaDatasets.workspaceId, SHARED_WORKSPACE_ID), eq(kalaDatasets.userId, SHARED_USER_ID)))
    if (datasets.length !== ids.length) return NextResponse.json({ error: 'One or more selected datasets are unavailable.' }, { status: 404 })
    if (targetColumn === 'tide_m' && datasets.some((dataset) => !isCoastalStation(dataset.stateCode, dataset.regionName))) return NextResponse.json({ error: 'Tide forecasts require observations from listed coastal gauge stations. Weather model runs are supported across India.' }, { status: 400 })
    if (datasets.some((dataset) => dataset.stateCode !== state.code)) return NextResponse.json({ error: 'Run one state or union territory at a time so the station graph uses the correct regional coordinates.' }, { status: 400 })
    if (datasets.reduce((total, dataset) => total + dataset.sizeBytes, 0) > 20 * 1024 * 1024) return NextResponse.json({ error: 'Select datasets totaling 20 MB or less for a single training run.' }, { status: 413 })
    const files = await Promise.all(datasets.map(async (dataset) => {
      const file = await get(dataset.blobPathname, { access: 'private' })
      if (!file || file.statusCode === 304) throw new Error(`The stored CSV for ${dataset.name} could not be read.`)
      return { dataset, csv: await new Response(file.stream).text() }
    }))
    let records = combineDatasets(files, targetColumn)
    if (records.length > 50_000) return NextResponse.json({ error: 'A single run supports up to 50,000 joined daily station observations.' }, { status: 413 })
    if (records.length < 120) return NextResponse.json({ error: `Only ${records.length} dated rows contain “${targetColumn}”. Upload more matched history; at least 120 target observations are required.` }, { status: 400 })

    let celestialHistoryNote = ''
    let comparisonWindow = 'Full selected history'
    const hasUploadedCelestialHistory = records.some((record) => Object.keys(record.values).some((key) => celestialPattern.test(key)))
    if (body.includeCelestial === true && !hasUploadedCelestialHistory) {
      let dates = [...new Set(records.map((record) => record.date))].sort()
      let firstDate = dates[0]
      let lastDate = dates.at(-1)
      let historyDays = firstDate && lastDate ? Math.round((Date.parse(`${lastDate}T00:00:00Z`) - Date.parse(`${firstDate}T00:00:00Z`)) / 86400000) : 0
      if (firstDate && lastDate && historyDays > 365) {
        const recentStart = addDays(lastDate, -364)
        records = records.filter((record) => record.date >= recentStart)
        dates = [...new Set(records.map((record) => record.date))].sort()
        firstDate = dates[0]
        lastDate = dates.at(-1)
        historyDays = firstDate && lastDate ? Math.round((Date.parse(`${lastDate}T00:00:00Z`) - Date.parse(`${firstDate}T00:00:00Z`)) / 86400000) : 0
        comparisonWindow = `Most recent 365-day paired window (${firstDate} to ${lastDate})`
      }
      if (firstDate && historyDays <= 365) {
        try {
          const historicalSeries = await fetchPlanetarySeries(firstDate, historyDays + 1, 20_000)
          records.forEach((record) => {
            const dayIndex = Math.round((Date.parse(`${record.date}T00:00:00Z`) - Date.parse(`${firstDate}T00:00:00Z`)) / 86400000)
            for (const [planet, longitudes] of historicalSeries) {
              const longitude = longitudes[dayIndex]
              if (Number.isFinite(longitude)) record.values[`${planet}_longitude_deg`] = longitude
            }
          })
        } catch {
          celestialHistoryNote = 'NASA JPL historical ephemeris could not be loaded for this run; include ephemeris columns in the selected CSVs and retry the comparison.'
        }
      } else {
        celestialHistoryNote = 'The selected data does not contain enough dated history for an automatic JPL comparison.'
      }
    } else if (body.includeCelestial === true && hasUploadedCelestialHistory) {
      comparisonWindow = 'Full selected history with uploaded ephemeris'
    }

    const { byLocation, graph, positions, samples, featureNames } = buildSamples(records, targetColumn, state.code)
    if (samples.length < 100) return NextResponse.json({ error: `Only ${samples.length} graph-temporal samples remain after creating 7-day lags. At least 100 are required.` }, { status: 400 })
    const celestialKeys = featureNames.filter((name) => celestialPattern.test(name.replace(/_(sin|cos)$/, '')))
    const includeCelestial = body.includeCelestial === true && celestialKeys.length > 0
    const activeFeatureNames = includeCelestial ? featureNames : featureNames.filter((name) => !celestialPattern.test(name.replace(/_(sin|cos)$/, '')))
    const allSamples = samples.map((sample) => ({ ...sample, values: activeFeatureNames.map((name) => {
      const sourceIndex = featureNames.indexOf(name)
      return sourceIndex >= 0 ? sample.values[sourceIndex] : 0
    }) }))
    const latestDate = records[records.length - 1].date
    const planetarySeriesPromise = includeCelestial
      ? fetchPlanetarySeries(addDays(latestDate, 1), forecastDays, 12_000).catch(() => null)
      : Promise.resolve(null)
    const dates = [...new Set(allSamples.map((sample) => sample.date))]
    const firstHoldoutDate = dates[Math.floor(dates.length * 0.8)]
    const split = firstHoldoutDate ? allSamples.findIndex((sample) => sample.date >= firstHoldoutDate) : -1
    if (split < 40 || split >= allSamples.length) return NextResponse.json({ error: 'The chronological holdout needs at least 40 training samples and one unseen date. Add more dated observations.' }, { status: 400 })
    const x = allSamples.map((sample) => sample.values)
    const y = allSamples.map((sample) => sample.target)
    const fitted = await fitNetwork(x, y, split)
    const testPredictions = fitted.predictions.slice(split)
    const testActual = y.slice(split)
    const mae = testPredictions.reduce((sum, value, index) => sum + Math.abs(value - testActual[index]), 0) / testActual.length
    const mse = testPredictions.reduce((sum, value, index) => sum + (value - testActual[index]) ** 2, 0) / testActual.length
    const rmse = Math.sqrt(mse)
    const actualMean = testActual.reduce((sum, value) => sum + value, 0) / testActual.length
    const predictionMean = testPredictions.reduce((sum, value) => sum + value, 0) / testPredictions.length
    const totalSquares = testActual.reduce((sum, value) => sum + (value - actualMean) ** 2, 0)
    const r2 = totalSquares > 0 ? 1 - mse * testActual.length / totalSquares : 0
    const covariance = testActual.reduce((sum, value, index) => sum + (value - actualMean) * (testPredictions[index] - predictionMean), 0)
    const predictionSquares = testPredictions.reduce((sum, value) => sum + (value - predictionMean) ** 2, 0)
    const correlation = totalSquares > 0 && predictionSquares > 0 ? covariance / Math.sqrt(totalSquares * predictionSquares) : 0
    const testStart = allSamples[split].date

    let ablation: Record<string, number | string | boolean> = { available: false, reason: celestialHistoryNote || 'Historical ephemeris features were not found, so the celestial comparison was not run.' }
    if (includeCelestial && celestialKeys.length) {
      const noCelestial = activeFeatureNames.filter((name) => !celestialPattern.test(name.replace(/_(sin|cos)$/, '')))
      const reducedX = allSamples.map((sample) => noCelestial.map((name) => sample.values[activeFeatureNames.indexOf(name)]))
      const baseline = await fitNetwork(reducedX, y, split)
      const baselinePredictions = baseline.predictions.slice(split)
      const baselineRmse = Math.sqrt(baselinePredictions.reduce((sum, value, index) => sum + (value - testActual[index]) ** 2, 0) / testActual.length)
      const improvementPct = baselineRmse === 0 ? 0 : (baselineRmse - rmse) / baselineRmse * 100
      ablation = { available: true, baselineRmse: Number(baselineRmse.toFixed(3)), celestialRmse: Number(rmse.toFixed(3)), improvementPct: Number(improvementPct.toFixed(2)), betterWithCelestial: rmse < baselineRmse, celestialFeatureCount: celestialKeys.length }
      baseline.model.dispose()
    }

    const planetarySeries = await planetarySeriesPromise
    const standardization = fitted.normalizedX
    const forecast = forecastNetwork(fitted.model, standardization, fitted.targetMean, fitted.targetScale, byLocation, graph, activeFeatureNames, targetColumn, forecastDays, planetarySeries, latestDate)
    fitted.model.dispose()
    const spread = rmse * 1.645
    const forecastWithBand = forecast.map((point) => ({ ...point, lower: Number((targetColumn === 'precipitation_mm' ? Math.max(0, point.value - spread) : point.value - spread).toFixed(3)), upper: Number((point.value + spread).toFixed(3)), value: Number(point.value.toFixed(3)) }))
    const metrics = { mae: Number(mae.toFixed(3)), mse: Number(mse.toFixed(3)), rmse: Number(rmse.toFixed(3)), r2: Number(r2.toFixed(4)), nse: Number(r2.toFixed(4)), correlation: Number(correlation.toFixed(4)), holdoutSamples: testActual.length, testStart, testEnd: allSamples[allSamples.length - 1].date, trainingSamples: split, stations: byLocation.size, graphEdges: [...graph.values()].reduce((sum, edges) => sum + edges.length, 0), targetMean: Number(actualMean.toFixed(3)) }
    const runId = randomUUID()
    const forecastDrivers = planetarySeries
      ? 'Future temperature, humidity, tide and soil values are held at the last uploaded observation; planetary vectors were queried from NASA JPL Horizons.'
      : includeCelestial
        ? 'Future weather and soil values are held at the last uploaded observation; historical planetary inputs are carried forward because future JPL vectors were unavailable.'
        : 'Future weather and soil values are held at the last uploaded observation; celestial inputs were not included.'
    const modelConfig = { architecture: 'Spatial neighbor aggregation + 7-day temporal lags + Dense(32)-Dense(16)-linear neural network', optimizer: 'Adam', epochs: 12, batchSize: 256, seed: TRAINING_SEED, split: 'chronological 80/20 holdout', comparisonWindow, forecastDays, includeCelestial, celestialFeatures: includeCelestial ? celestialKeys : [], forecastDrivers, dataFrequency: 'daily; repeated same-day tides are aggregated by daily maximum' }
    await db.insert(kalaModelRuns).values({ id: runId, workspaceId: SHARED_WORKSPACE_ID, userId: SHARED_USER_ID, stateCode: state.code, regionName: String(body.regionName ?? state.name).slice(0, 100), targetColumn, datasetIds: datasets.map((dataset) => dataset.id), metrics, ablation, forecast: forecastWithBand, modelConfig })
    return NextResponse.json({ run: { id: runId, stateCode: state.code, regionName: String(body.regionName ?? state.name), targetColumn, metrics, ablation, forecast: forecastWithBand, modelConfig, featureNames: activeFeatureNames, dataEnd: latestDate, positions: Object.fromEntries(positions), sourceDatasets: datasets.map((dataset) => dataset.name) } }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Model training failed.' }, { status: 502 })
  }
}
