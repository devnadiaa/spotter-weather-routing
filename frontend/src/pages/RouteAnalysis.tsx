import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Route,
  ShieldCheck,
  Clock3,
  CloudRain,
  Wind,
  ArrowRight,
  AlertTriangle,
  MapPin,
  Activity,
} from 'lucide-react'
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
  useMap,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

type RiskFactorName = 'wind' | 'rainfall' | 'snowfall'

type CheckpointData = {
  checkpoint_number: number
  latitude: number
  longitude: number
  distance_miles: number
  eta: string
  origin_timezone?: string
  overall_risk: string
  risk_details?: Partial<Record<RiskFactorName, string>>
  weather?: {
    wind_speed?: number | string | null
    rainfall?: number | string | null
    snowfall?: number | string | null
  }
}

type RouteData = {
  route_id: number
  route_name: string
  distance_km: number
  travel_time_minutes: number
  travel_time_seconds: number
  traffic_delay_seconds: number
  points: { lat: number; lon: number }[]
  checkpoints: CheckpointData[]
  risk_summary: {
    severe_checkpoints: number
    high_checkpoints: number
    severe_miles: number
    high_miles: number
    average_risk: number
  }
  recommendation_rank: number
  recommended: boolean
}

type AnalysisData = {
  success: boolean
  message: string
  load_weight: number
  checkpoint_interval: number
  total_routes: number
  recommended_route: string
  data: {
    origin: {
      lat: number
      lon: number
      address: string
    }
    destination: {
      lat: number
      lon: number
      address: string
    }
    routes: RouteData[]
  }
}

const riskColors: Record<string, string> = {
  Low: '#10b981',
  Moderate: '#eab308',
  High: '#f97316',
  Severe: '#ef4444',
  'No Travel': '#991b1b',
}

const riskLevels = [
  { label: 'Low', color: 'bg-emerald-500' },
  { label: 'Moderate', color: 'bg-yellow-400' },
  { label: 'High', color: 'bg-orange-500' },
  { label: 'Severe', color: 'bg-red-500' },
  { label: 'No Travel', color: 'bg-red-900' },
]

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours === 0) {
    return `${remainingMinutes} min`
  }

  return `${hours}h ${remainingMinutes}m`
}

function getRiskClass(risk: string) {
  const classes: Record<string, string> = {
    Low: 'bg-emerald-100 text-emerald-700',
    Moderate: 'bg-yellow-100 text-yellow-700',
    High: 'bg-orange-100 text-orange-700',
    Severe: 'bg-red-100 text-red-700',
    'No Travel': 'bg-red-200 text-red-900',
  }

  return classes[risk] || 'bg-slate-100 text-slate-600'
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

function getMaximumRisk(
  checkpoints: CheckpointData[],
  factor: RiskFactorName
) {
  const risks = checkpoints.map((checkpoint) => {
    const details = checkpoint.risk_details || {}
    return details[factor] || 'Low'
  })

  return risks.reduce((highest, current) => {
    return getRiskValue(current) > getRiskValue(highest)
      ? current
      : highest
  }, 'Low')
}

function getMaximumWeatherValue(
  checkpoints: CheckpointData[],
  field: 'wind_speed' | 'rainfall' | 'snowfall'
) {
  const values = checkpoints.map((checkpoint) => {
    return Number(checkpoint.weather?.[field] || 0)
  })

  return values.length > 0 ? Math.max(...values) : 0
}

function RouteMap({ route }: { route: RouteData }) {
  const coordinates = route.points.map((point) => [
    point.lat,
    point.lon,
  ] as [number, number])

  const center: [number, number] = coordinates.length > 0
    ? coordinates[Math.floor(coordinates.length / 2)]
    : [23.8103, 90.4125]

  return (
    <MapContainer
      center={center}
      zoom={7}
      scrollWheelZoom
      className="h-[430px] w-full"
    >
      <MapBounds coordinates={coordinates} />

      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <Polyline
        positions={coordinates}
        pathOptions={{
          color: '#2563eb',
          weight: 5,
          opacity: 0.85,
        }}
      />

      {route.checkpoints.map((checkpoint, index) => {
        const risk = checkpoint.overall_risk || 'Low'

        return (
          <CircleMarker
            key={index}
            center={[
              checkpoint.latitude,
              checkpoint.longitude,
            ]}
            radius={7}
            pathOptions={{
              color: '#ffffff',
              weight: 2,
              fillColor: riskColors[risk] || '#64748b',
              fillOpacity: 1,
            }}
          >
            <Popup>
              <div className="space-y-1">
                <strong>
                  Checkpoint {checkpoint.checkpoint_number}
                </strong>
                <p>Distance: {checkpoint.distance_miles} miles</p>
                <p>Risk: {risk}</p>
                <p>Wind: {checkpoint.weather?.wind_speed ?? '—'} mph</p>
                <p>Rain: {checkpoint.weather?.rainfall ?? '—'} in/hr</p>
                <p>Snow: {checkpoint.weather?.snowfall ?? '—'} in/hr</p>
              </div>
            </Popup>
          </CircleMarker>
        )
      })}

      {coordinates.length > 0 && (
        <>
          <CircleMarker
            center={coordinates[0]}
            radius={9}
            pathOptions={{
              color: '#ffffff',
              fillColor: '#16a34a',
              fillOpacity: 1,
            }}
          >
            <Popup>Trip Origin</Popup>
          </CircleMarker>

          <CircleMarker
            center={coordinates[coordinates.length - 1]}
            radius={9}
            pathOptions={{
              color: '#ffffff',
              fillColor: '#dc2626',
              fillOpacity: 1,
            }}
          >
            <Popup>Trip Destination</Popup>
          </CircleMarker>
        </>
      )}
    </MapContainer>
  )
}

function MapBounds({
  coordinates,
}: {
  coordinates: [number, number][]
}) {
  const map = useMap()

  if (coordinates.length > 1) {
    map.fitBounds(coordinates, {
      padding: [35, 35],
    })
  }

  return null
}

function RouteAnalysis() {
  const [analysis] = useState<AnalysisData | null>(() => {
    const storedResults = sessionStorage.getItem('spotterroute-results')

    if (storedResults) {
      try {
        return JSON.parse(storedResults) as AnalysisData
      } catch {
        return null
      }
    }

    return null
  })

  const routes = analysis?.data?.routes || []

  const [selectedRouteId, setSelectedRouteId] = useState(
    routes[0]?.route_id || 0
  )

  const selectedRoute = routes.find(
    (route) => route.route_id === selectedRouteId
  ) || routes[0]

  if (!analysis || routes.length === 0 || !selectedRoute) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Route size={30} />
        </div>

        <h2 className="mt-6 text-2xl font-bold text-slate-900">
          No Route Analysis Found
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          Plan a trip first to generate route options and weather safety analysis.
        </p>

        <Link
          to="/plan-trip"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
        >
          Plan Your Trip
          <ArrowRight size={17} />
        </Link>
      </div>
    )
  }

  const checkpoints = selectedRoute.checkpoints || []

  const weatherAlerts = checkpoints.filter((checkpoint) => {
    return ['High', 'Severe', 'No Travel'].includes(
      checkpoint.overall_risk
    )
  }).length

  const maximumWindRisk = getMaximumRisk(checkpoints, 'wind')
  const maximumRainRisk = getMaximumRisk(checkpoints, 'rainfall')
  const maximumSnowRisk = getMaximumRisk(checkpoints, 'snowfall')

  const maximumWind = getMaximumWeatherValue(
    checkpoints,
    'wind_speed'
  )

  const maximumRain = getMaximumWeatherValue(
    checkpoints,
    'rainfall'
  )

  const maximumSnow = getMaximumWeatherValue(
    checkpoints,
    'snowfall'
  )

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

        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-4 py-2 text-xs font-bold tracking-wider text-blue-200 backdrop-blur">
            <Activity size={15} />
            INTELLIGENT ROUTE ANALYSIS
          </span>

          <h1 className="mt-7 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
            Every Route.
            <span className="mt-2 block bg-gradient-to-r from-sky-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
              Every Risk. Analyzed.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Explore weather conditions, compare route safety, and make
            smarter decisions before your truck hits the road.
          </p>

          <div className="mx-auto mt-8 flex max-w-2xl flex-col items-center justify-center gap-3 sm:flex-row">
            <div className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-5 py-4 text-left backdrop-blur sm:w-auto sm:min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <MapPin size={20} />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Origin
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-white">
                  {analysis.data.origin.address}
                </p>
              </div>
            </div>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10 text-blue-300">
              <ArrowRight size={17} />
            </div>

            <div className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-5 py-4 text-left backdrop-blur sm:w-auto sm:min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-400/15 text-rose-300">
                <MapPin size={20} />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Destination
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-white">
                  {analysis.data.destination.address}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-400/15 text-blue-300">
                <Route size={22} />
              </div>
              <p className="mt-3 text-2xl font-extrabold">
                {analysis.total_routes}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-300">
                Routes Available
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-violet-400/15 text-violet-300">
                <MapPin size={22} />
              </div>
              <p className="mt-3 text-2xl font-extrabold">
                {analysis.checkpoint_interval} mi
              </p>
              <p className="mt-1 text-xs font-medium text-slate-300">
                Checkpoint Interval
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <ShieldCheck size={22} />
              </div>
              <p className="mt-3 text-2xl font-extrabold">
                {analysis.load_weight.toLocaleString()} lbs
              </p>
              <p className="mt-1 text-xs font-medium text-slate-300">
                Truck Load
              </p>
            </div>
          </div>

          <Link
            to="/plan-trip"
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-blue-800 shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-blue-50 hover:shadow-xl"
          >
            Plan a New Trip
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            Route Intelligence
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            Route Overview
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Live results from your trip's weather and safety analysis.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            icon={<Route size={21} />}
            label="Routes Available"
            value={String(analysis.total_routes)}
            description="Routes returned by routing API"
            color="blue"
          />

          <SummaryCard
            icon={<ShieldCheck size={21} />}
            label="Safest Route"
            value={analysis.recommended_route}
            description="Best available risk score"
            color="emerald"
          />

          <SummaryCard
            icon={<Clock3 size={21} />}
            label="Estimated Travel"
            value={formatDuration(selectedRoute.travel_time_minutes)}
            description="Selected route duration"
            color="violet"
          />

          <SummaryCard
            icon={<AlertTriangle size={21} />}
            label="Weather Alerts"
            value={String(weatherAlerts)}
            description="High or greater risk checkpoints"
            color="amber"
          />
        </div>
      </section>

      <section className="grid items-start gap-6 lg:grid-cols-[1fr_350px]">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Interactive Route Map
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Route path and weather risk checkpoints
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              {selectedRoute.route_name}
            </span>
          </div>

          <RouteMap route={selectedRoute} />

          <div className="flex flex-wrap gap-5 border-t border-slate-100 px-5 py-4">
            {riskLevels.map((level) => (
              <Legend
                key={level.label}
                color={level.color}
                label={level.label}
              />
            ))}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">
              Route Comparison
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Select a route to explore its weather conditions and checkpoints.
            </p>

            <div className="mt-6 space-y-3">
              {routes.map((route) => (
                <button
                  key={route.route_id}
                  type="button"
                  onClick={() => setSelectedRouteId(route.route_id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selectedRoute.route_id === route.route_id
                      ? 'border-blue-400 bg-blue-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-blue-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-800">
                      {route.route_name}
                    </span>

                    {route.recommended && (
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-700">
                        SAFEST
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    {route.distance_km} km ·{' '}
                    {formatDuration(route.travel_time_minutes)}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <span className="rounded-md bg-red-50 px-2 py-2 text-[10px] font-semibold text-red-700">
                      Severe: {route.risk_summary.severe_miles ?? 0} mi
                    </span>

                    <span className="rounded-md bg-orange-50 px-2 py-2 text-[10px] font-semibold text-orange-700">
                      High: {route.risk_summary.high_miles ?? 0} mi
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Severe checkpoints: {route.risk_summary.severe_checkpoints ?? 0}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    High checkpoints: {route.risk_summary.high_checkpoints ?? 0}
                  </p>

                  <p className="mt-2 text-xs font-semibold text-slate-600">
                    Average risk score: {route.risk_summary.average_risk}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">
              Weather Risk Factors
            </h3>

            <div className="mt-5 space-y-5">
              <RiskFactor
                icon={<Wind size={18} />}
                label="Wind Speed"
                value={`${maximumWind} mph`}
                risk={maximumWindRisk}
              />

              <RiskFactor
                icon={<CloudRain size={18} />}
                label="Rainfall"
                value={`${maximumRain} in/hr`}
                risk={maximumRainRisk}
              />

              <RiskFactor
                icon={<MapPin size={18} />}
                label="Snowfall"
                value={`${maximumSnow} in/hr`}
                risk={maximumSnowRisk}
              />
            </div>

            <div className="mt-5 rounded-xl bg-blue-50 p-4">
              <p className="text-xs leading-5 text-blue-800">
                Weather conditions are evaluated at each checkpoint using
                estimated arrival times and truck load weight.
              </p>
            </div>
          </div>
        </aside>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Weather Intelligence
              </p>

              <h2 className="mt-2 text-xl font-bold text-slate-900">
                Route Checkpoints
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Weather conditions and risk assessment along the selected route.
              </p>
            </div>

            <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
              {checkpoints.length} Checkpoints
            </span>
          </div>
        </div>

        {checkpoints.length > 0 ? (
          <div className="max-h-[550px] overflow-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead className="sticky top-0 bg-slate-50">
                <tr className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-4">Checkpoint</th>
                  <th className="px-5 py-4">Distance</th>
                  <th className="px-5 py-4">Estimated Arrival</th>
                  <th className="px-5 py-4">Wind</th>
                  <th className="px-5 py-4">Rain</th>
                  <th className="px-5 py-4">Snow</th>
                  <th className="px-5 py-4">Overall Risk</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {checkpoints.map((checkpoint, index) => (
                  <tr
                    key={index}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <span className="text-sm font-bold text-slate-800">
                        #{checkpoint.checkpoint_number}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {checkpoint.distance_miles} mi
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                     {new Date(checkpoint.eta).toLocaleString('en-US', {
                     timeZone: checkpoint.origin_timezone || 'UTC',
                    })}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {checkpoint.weather?.wind_speed ?? '—'} mph
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {checkpoint.weather?.rainfall ?? '—'} in/hr
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {checkpoint.weather?.snowfall ?? '—'} in/hr
                    </td>

                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${getRiskClass(checkpoint.overall_risk)}`}>
                        {checkpoint.overall_risk}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-6 text-sm text-slate-500">
            No weather checkpoints are available for this route.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-violet-100 bg-gradient-to-r from-blue-50 to-violet-50 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
              Next Step
            </p>

            <h3 className="mt-2 text-xl font-bold text-slate-900">
              Ready to explore weather forecasts?
            </h3>

            <p className="mt-2 text-sm text-slate-600">
              Explore the weather intelligence for your journey.
            </p>
          </div>

          <Link
            to="/weather"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5"
          >
            View Weather
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </div>
  )
}

function SummaryCard({
  icon,
  label,
  value,
  description,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string
  description: string
  color: 'blue' | 'emerald' | 'violet' | 'amber'
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    violet: 'bg-violet-50 text-violet-600',
    amber: 'bg-amber-50 text-amber-600',
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[color]}`}>
        {icon}
      </div>

      <p className="mt-5 text-sm font-medium text-slate-500">
        {label}
      </p>

      <h3 className="mt-1 break-words text-2xl font-extrabold text-slate-900">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-400">
        {description}
      </p>
    </div>
  )
}

function Legend({
  color,
  label,
}: {
  color: string
  label: string
}) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      <span className="text-xs font-medium text-slate-600">
        {label}
      </span>
    </div>
  )
}

function RiskFactor({
  icon,
  label,
  value,
  risk,
}: {
  icon: React.ReactNode
  label: string
  value: string
  risk: string
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-700">
          {label}
        </p>

        <p className="mt-1 text-xs text-slate-500">
          {value}
        </p>
      </div>

      <span className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${getRiskClass(risk)}`}>
        {risk}
      </span>
    </div>
  )
}

export default RouteAnalysis