import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  CloudSnow,
  Wind,
  Droplets,
  Thermometer,
  Clock3,
  Activity,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  CloudSun,
} from 'lucide-react'
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Popup,
  useMap,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getWeatherForecast } from '../services/api'
import type { WeatherForecastResult } from '../services/api'

interface RouteCheckpoint {
  checkpoint_number: number
  distance_miles: number
  latitude: number
  longitude: number
}

interface RouteData {
  route_name: string
  recommended?: boolean
  points?: {
    lat: number
    lon: number
  }[]
  checkpoints: RouteCheckpoint[]
}

interface StoredResults {
  load_weight: number
  data: {
    routes: RouteData[]
  }
}

interface StoredTrip {
  departureDateTime: string
}

interface WeatherMetricProps {
  icon: ReactNode
  label: string
  value: string
  unit: string
  description: string
  color: 'orange' | 'blue' | 'cyan' | 'violet'
}

type HeatPoint = [number, number, number]

const riskColors: Record<string, string> = {
  Low: '#10b981',
  Moderate: '#eab308',
  High: '#f97316',
  Severe: '#ef4444',
  'No Travel': '#0f172a',
}

function getRiskIntensity(risk: string) {
  const values: Record<string, number> = {
    Low: 0.2,
    Moderate: 0.4,
    High: 0.6,
    Severe: 0.8,
    'No Travel': 1,
  }

  return values[risk] || 0
}

function HeatmapLayer({ points }: { points: HeatPoint[] }) {
  const map = useMap()

  useEffect(() => {
    const canvas = L.DomUtil.create(
      'canvas',
      'leaflet-weather-heatmap'
    ) as HTMLCanvasElement

    const context = canvas.getContext('2d')

    if (context === null) {
      return
    }

    const pane = map.getPanes().overlayPane

    canvas.style.position = 'absolute'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = '250'

    pane.appendChild(canvas)

    const drawHeatmap = () => {
      const size = map.getSize()
      const topLeft = map.containerPointToLayerPoint([0, 0])

      canvas.width = size.x
      canvas.height = size.y

      L.DomUtil.setPosition(canvas, topLeft)

      context.clearRect(0, 0, size.x, size.y)
      context.globalCompositeOperation = 'lighter'

      points.forEach(([latitude, longitude, intensity]) => {
        const position = map
          .latLngToLayerPoint([latitude, longitude])
          .subtract(topLeft)

        const color = intensity >= 0.8
          ? '239, 68, 68'
          : intensity >= 0.6
            ? '249, 115, 22'
            : intensity >= 0.4
              ? '234, 179, 8'
              : '16, 185, 129'

        const radius = 75
        const opacity = 0.18 + intensity * 0.16

        const gradient = context.createRadialGradient(
          position.x,
          position.y,
          0,
          position.x,
          position.y,
          radius
        )

        gradient.addColorStop(
          0,
          `rgba(${color}, ${opacity})`
        )

        gradient.addColorStop(
          0.35,
          `rgba(${color}, ${opacity * 0.7})`
        )

        gradient.addColorStop(
          0.7,
          `rgba(${color}, ${opacity * 0.25})`
        )

        gradient.addColorStop(
          1,
          `rgba(${color}, 0)`
        )

        context.fillStyle = gradient

        context.beginPath()
        context.arc(
          position.x,
          position.y,
          radius,
          0,
          Math.PI * 2
        )
        context.fill()
      })

      context.globalCompositeOperation = 'source-over'
    }

    drawHeatmap()

    map.on('moveend', drawHeatmap)
    map.on('zoomend', drawHeatmap)
    map.on('resize', drawHeatmap)

    return () => {
      map.off('moveend', drawHeatmap)
      map.off('zoomend', drawHeatmap)
      map.off('resize', drawHeatmap)

      if (pane.contains(canvas)) {
        pane.removeChild(canvas)
      }
    }
  }, [map, points])

  return null
}

function FitMapBounds({
  points,
}: {
  points: [number, number][]
}) {
  const map = useMap()

  useEffect(() => {
    if (points.length > 1) {
      const bounds = L.latLngBounds(points)

      map.fitBounds(bounds, {
        padding: [40, 40],
        maxZoom: 8,
      })
    } else if (points.length === 1) {
      map.setView(points[0], 8)
    }
  }, [map, points])

  return null
}

function WeatherForecast() {
  const [forecastHour, setForecastHour] = useState(0)
  const [forecastData, setForecastData] = useState<WeatherForecastResult[]>([])
  const [route, setRoute] = useState<RouteData | null>(null)
  const [loadWeight, setLoadWeight] = useState(0)
  const [departureDateTime, setDepartureDateTime] = useState('')
  const [originTimezone, setOriginTimezone] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadForecast = async () => {
      const storedResults = sessionStorage.getItem('spotterroute-results')
      const storedTrip = sessionStorage.getItem('spotterroute-trip')

      if (storedResults === null || storedTrip === null) {
        setError('No trip analysis found. Please plan a trip first.')
        return
      }

      try {
        const results = JSON.parse(storedResults) as StoredResults
        const trip = JSON.parse(storedTrip) as StoredTrip

        if (!trip.departureDateTime) {
          setError('Trip departure time is unavailable. Please plan a trip again.')
          return
        }

        const selectedRoute = results.data.routes.find(
          (item) => item.recommended === true
        ) || results.data.routes[0]

        if (!selectedRoute || selectedRoute.checkpoints.length === 0) {
          setError('No route checkpoints are available.')
          return
        }

        setRoute(selectedRoute)
        setLoadWeight(results.load_weight)
        setDepartureDateTime(trip.departureDateTime)
        setIsLoading(true)
        setError('')

        const response = await getWeatherForecast(
          selectedRoute.checkpoints,
          results.load_weight,
          trip.departureDateTime
        )

        setForecastData(response.data)
        setDepartureDateTime(response.departure_time)
        setOriginTimezone(response.origin_timezone || '')
        setForecastHour(0)
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : 'Unable to load weather forecast.'
        )
      } finally {
        setIsLoading(false)
      }
    }

    loadForecast()
  }, [])

  const selectedForecasts = forecastData
    .map((checkpoint) => ({
      ...checkpoint,
      weather: checkpoint.forecast[forecastHour],
    }))
    .filter((checkpoint) => checkpoint.weather !== undefined)

  const currentWeather = selectedForecasts[0]?.weather

  const weatherDate = currentWeather
    ? formatForecastDate(
        currentWeather.time,
        selectedForecasts[0]?.timezone
      )
    : 'Forecast unavailable'

  const averageRisk = selectedForecasts.length > 0
    ? selectedForecasts.reduce(
        (total, item) => total + getRiskValue(item.weather.overall_risk),
        0
      ) / selectedForecasts.length
    : 0

  const highestRisk = selectedForecasts.reduce(
    (highest, item) =>
      getRiskValue(item.weather.overall_risk) > getRiskValue(highest)
        ? item.weather.overall_risk
        : highest,
    'Low'
  )

  const routeCoordinates = route?.points?.map(
    (point) => [point.lat, point.lon] as [number, number]
  ) || []

  const heatmapPoints: HeatPoint[] = selectedForecasts.map(
    (checkpoint) => [
      checkpoint.latitude,
      checkpoint.longitude,
      getRiskIntensity(checkpoint.weather.overall_risk),
    ]
  )

  const mapBoundsPoints: [number, number][] = [
    ...routeCoordinates,
    ...selectedForecasts.map(
      (checkpoint) => [
        checkpoint.latitude,
        checkpoint.longitude,
      ] as [number, number]
    ),
  ]

  const mapCenter: [number, number] = selectedForecasts.length > 0
    ? [
        selectedForecasts[0].latitude,
        selectedForecasts[0].longitude,
      ]
    : [23.8103, 90.4125]

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#07152f] via-[#102c60] to-[#31236b] px-6 py-12 text-white shadow-xl sm:px-10 sm:py-14 lg:px-14">
        <div className="absolute inset-0 -z-10 opacity-[0.08]">
          <div
            className="h-full w-full"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
              backgroundSize: '38px 38px',
            }}
          />
        </div>

        <div className="absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 -z-10 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-4 py-2 text-xs font-bold tracking-wider text-blue-200 backdrop-blur">
            <Activity size={15} />
            ADVANCED WEATHER INTELLIGENCE
          </span>

          <h1 className="mt-7 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
            Understand the Weather.
            <span className="mt-2 block bg-gradient-to-r from-sky-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
              Protect Every Journey.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Monitor forecast conditions, evaluate weather risks, and prepare
            for changing conditions throughout your truck journey.
          </p>

          <div className="mx-auto mt-9 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-400/15 text-blue-300">
                <Clock3 size={22} />
              </div>
              <p className="mt-3 text-2xl font-extrabold">0–48 Hours</p>
              <p className="mt-1 text-xs font-medium text-slate-300">
                Forecast Window
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-violet-400/15 text-violet-300">
                <CloudSun size={22} />
              </div>
              <p className="mt-3 text-2xl font-extrabold">Multi-Condition</p>
              <p className="mt-1 text-xs font-medium text-slate-300">
                Weather Monitoring
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <ShieldCheck size={22} />
              </div>
              <p className="mt-3 text-2xl font-extrabold">Risk Aware</p>
              <p className="mt-1 text-xs font-medium text-slate-300">
                Safety Assessment
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/plan-trip"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-blue-800 shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-blue-50 hover:shadow-xl"
            >
              Plan a New Journey
              <ArrowRight size={17} />
            </Link>

            <a
              href="#weather-conditions"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
            >
              Explore Forecast
              <CloudSun size={17} />
            </a>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-1 shrink-0 text-orange-600" />
            <div>
              <h3 className="font-bold text-orange-900">
                Weather Forecast Unavailable
              </h3>
              <p className="mt-1 text-sm text-orange-700">{error}</p>
              <Link
                to="/plan-trip"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700"
              >
                Plan a Trip
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <RefreshCw size={32} className="animate-spin text-blue-600" />
          <h3 className="mt-5 font-bold text-slate-800">
            Loading Weather Intelligence
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Collecting 48-hour forecasts for route checkpoints.
          </p>
        </div>
      )}

      {!isLoading && forecastData.length > 0 && (
        <>
          <section id="weather-conditions">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                Weather Intelligence
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                Weather Conditions
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Forecast conditions for {route?.route_name} at {weatherDate}.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <WeatherMetric
                icon={<Thermometer size={21} />}
                label="Temperature"
                value={formatValue(currentWeather?.temperature)}
                unit="°C"
                description="Air temperature"
                color="orange"
              />
              <WeatherMetric
                icon={<Wind size={21} />}
                label="Wind Speed"
                value={formatValue(currentWeather?.wind_speed)}
                unit="mph"
                description="Wind conditions"
                color="blue"
              />
              <WeatherMetric
                icon={<Droplets size={21} />}
                label="Rainfall"
                value={formatValue(currentWeather?.rainfall)}
                unit="in"
                description="Hourly precipitation"
                color="cyan"
              />
              <WeatherMetric
                icon={<CloudSnow size={21} />}
                label="Snowfall"
                value={formatValue(currentWeather?.snowfall)}
                unit="in"
                description="Hourly snowfall"
                color="violet"
              />
            </div>
          </section>

          <section className="grid items-start gap-6 lg:grid-cols-[1fr_330px]">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Forecast Explorer
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    48-Hour Weather Timeline
                  </h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Explore forecast conditions along your selected route.
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                  <Clock3 size={15} className="mr-2 inline" />
                  {forecastHour} Hours Ahead
                </div>
              </div>

              <div className="mt-10">
                <div className="mb-4 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Departure</span>
                  <span>+24 Hours</span>
                  <span>+48 Hours</span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="48"
                  step="1"
                  value={forecastHour}
                  onChange={(event) =>
                    setForecastHour(Number(event.target.value))
                  }
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-blue-200 to-violet-200 accent-blue-600"
                  aria-label="Forecast hour"
                />

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setForecastHour(0)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Departure Time
                  </button>
                  <button
                    type="button"
                    onClick={() => setForecastHour(24)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    +24 Hours
                  </button>
                  <button
                    type="button"
                    onClick={() => setForecastHour(48)}
                    className="rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow-md transition hover:opacity-90"
                  >
                    +48 Hours
                  </button>
                </div>
              </div>

              <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Selected Forecast
                    </p>
                    <p className="mt-2 font-bold text-slate-900">
                      {weatherDate}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Trip departure: {formatDepartureDate(departureDateTime, originTimezone)}
                    </p>
                  </div>
                  <RiskBadge risk={highestRisk} />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <SummaryValue
                    label="Route Checkpoints"
                    value={String(selectedForecasts.length)}
                  />
                  <SummaryValue
                    label="Average Risk"
                    value={averageRisk.toFixed(2)}
                  />
                  <SummaryValue
                    label="Load Weight"
                    value={`${loadWeight.toLocaleString()} lbs`}
                  />
                </div>
              </div>
            </div>

            <aside className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">
                  Weather Risk Levels
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Risk classification based on weather conditions.
                </p>
                <div className="mt-6 space-y-4">
                  <RiskLevel color="bg-emerald-500" label="Low" />
                  <RiskLevel color="bg-yellow-400" label="Moderate" />
                  <RiskLevel color="bg-orange-500" label="High" />
                  <RiskLevel color="bg-red-500" label="Severe" />
                  <RiskLevel color="bg-slate-900" label="No Travel" />
                </div>
              </div>

              <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-violet-50 p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                  <ShieldCheck size={23} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  Safety Comes First
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  The highest weather risk across the selected route is{' '}
                  <strong>{highestRisk}</strong>.
                  Always consider changing conditions before departure.
                </p>
              </div>
            </aside>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Geographic Weather Intelligence
                </p>
                <h2 className="mt-2 text-xl font-bold text-slate-900">
                  Weather Heatmap
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Weather risk intensity across route checkpoints.
                </p>
              </div>
              <span className="rounded-full bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">
                {route?.route_name}
              </span>
            </div>

            <div className="relative h-[430px] w-full">
              <MapContainer
                center={mapCenter}
                zoom={6}
                scrollWheelZoom={true}
                className="h-full w-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <FitMapBounds points={mapBoundsPoints} />

                <HeatmapLayer points={heatmapPoints} />

                {routeCoordinates.length > 0 && (
                  <Polyline
                    positions={routeCoordinates}
                    pathOptions={{
                      color: '#2563eb',
                      weight: 4,
                      opacity: 0.8,
                    }}
                  />
                )}

                {selectedForecasts.map((checkpoint) => (
                  <CircleMarker
                    key={checkpoint.checkpoint_number}
                    center={[
                      checkpoint.latitude,
                      checkpoint.longitude,
                    ]}
                    radius={7}
                    pathOptions={{
                      color: riskColors[checkpoint.weather.overall_risk],
                      fillColor: riskColors[checkpoint.weather.overall_risk],
                      fillOpacity: 1,
                      weight: 2,
                    }}
                  >
                    <Popup>
                      <div className="space-y-2">
                        <strong>
                          Checkpoint {checkpoint.checkpoint_number}
                        </strong>
                        <p>
                          Distance: {checkpoint.distance_miles} miles
                        </p>
                        <p>Risk: {checkpoint.weather.overall_risk}</p>
                        <p>
                          Temperature: {checkpoint.weather.temperature} °C
                        </p>
                        <p>Wind: {checkpoint.weather.wind_speed} mph</p>
                        <p>Rainfall: {checkpoint.weather.rainfall} in</p>
                        <p>Snowfall: {checkpoint.weather.snowfall} in</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>

            <div className="flex flex-wrap gap-5 border-t border-slate-100 p-5">
              <MapLegend color="bg-emerald-500" label="Low" />
              <MapLegend color="bg-yellow-400" label="Moderate" />
              <MapLegend color="bg-orange-500" label="High" />
              <MapLegend color="bg-red-500" label="Severe" />
              <MapLegend color="bg-slate-900" label="No Travel" />
            </div>
          </section>
        </>
      )}

      <section className="rounded-2xl border border-violet-100 bg-gradient-to-r from-blue-50 to-violet-50 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
              Explore More
            </p>
            <h3 className="mt-2 text-xl font-bold text-slate-900">
              Plan Your Next Safe Journey
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Analyze routes with weather-aware safety assessment.
            </p>
          </div>

          <Link
            to="/plan-trip"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5"
          >
            Start Planning
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </div>
  )
}

function formatForecastDate(value: string, timezone?: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Forecast unavailable'
  }

  try {
    return date.toLocaleString('en-US', {
      timeZone: timezone || undefined,
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return date.toLocaleString()
  }
}

function formatDepartureDate(value: string, timezone?: string) {
  if (!value) {
    return 'Unavailable'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Unavailable'
  }

  try {
    return date.toLocaleString('en-US', {
      timeZone: timezone || undefined,
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return date.toLocaleString()
  }
}

function getRiskValue(risk: string) {
  const values: Record<string, number> = {
    Low: 1,
    Moderate: 2,
    High: 3,
    Severe: 4,
    'No Travel': 5,
  }

  return values[risk] || 0
}

function formatValue(value: number | undefined) {
  return value === undefined ? '—' : value.toFixed(1)
}

function SummaryValue({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-bold text-slate-900">{value}</p>
    </div>
  )
}

function RiskBadge({ risk }: { risk: string }) {
  const colors: Record<string, string> = {
    Low: 'bg-emerald-100 text-emerald-700',
    Moderate: 'bg-yellow-100 text-yellow-700',
    High: 'bg-orange-100 text-orange-700',
    Severe: 'bg-red-100 text-red-700',
    'No Travel': 'bg-slate-900 text-white',
  }

  return (
    <span
      className={`rounded-full px-3 py-2 text-xs font-bold ${colors[risk] || 'bg-slate-100 text-slate-600'}`}
    >
      {risk} Risk
    </span>
  )
}

function WeatherMetric({
  icon,
  label,
  value,
  unit,
  description,
  color,
}: WeatherMetricProps) {
  const colors = {
    orange: 'bg-orange-50 text-orange-600',
    blue: 'bg-blue-50 text-blue-600',
    cyan: 'bg-cyan-50 text-cyan-600',
    violet: 'bg-violet-50 text-violet-600',
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[color]}`}
      >
        {icon}
      </div>

      <p className="mt-5 text-sm font-medium text-slate-500">{label}</p>

      <div className="mt-1 flex items-baseline gap-1">
        <span className="text-2xl font-extrabold text-slate-900">
          {value}
        </span>
        <span className="text-xs font-medium text-slate-400">{unit}</span>
      </div>

      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  )
}

function RiskLevel({
  color,
  label,
}: {
  color: string
  label: string
}) {
  return (
    <div className="flex items-center gap-3">
      <span className={`h-3 w-3 rounded-full ${color}`} />
      <span className="text-sm font-semibold text-slate-700">{label}</span>
    </div>
  )
}

function MapLegend({
  color,
  label,
}: {
  color: string
  label: string
}) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-3 w-3 rounded-full ${color}`} />
      <span className="text-xs font-semibold text-slate-600">{label}</span>
    </div>
  )
}

export default WeatherForecast