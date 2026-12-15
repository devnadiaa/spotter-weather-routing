import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  CloudSun,
  MapPin,
  Route,
  ShieldCheck,
  Truck,
  Clock3,
  Weight,
  Wind,
  CloudRain,
  Snowflake,
  Navigation,
  Map,
  CheckCircle2,
  Sparkles,
  History,
  CalendarDays,
  Eye,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'

interface TripData {
  origin: string
  destination: string
  departureDateTime: string
  loadWeight: number
  checkpointInterval: number
}

interface TripHistoryItem {
  id: number
  savedAt: string
  trip: TripData
  results: unknown
}

function Dashboard() {
  const navigate = useNavigate()
  const [showAllTrips, setShowAllTrips] = useState(false)

  const [tripHistory] = useState<TripHistoryItem[]>(() => {
    try {
      const storedHistory = localStorage.getItem(
        'spotterroute-trip-history'
      )

      const parsedHistory = storedHistory
        ? JSON.parse(storedHistory)
        : []

      if (Array.isArray(parsedHistory)) {
        return parsedHistory.filter(
          (item) =>
            item &&
            item.trip &&
            item.results &&
            item.id &&
            item.trip.origin &&
            item.trip.destination
        )
      }

      return []
    } catch {
      return []
    }
  })

  const visibleTrips = showAllTrips
    ? tripHistory
    : tripHistory.slice(0, 3)

  const handleViewTrip = (trip: TripHistoryItem) => {
    sessionStorage.setItem(
      'spotterroute-trip',
      JSON.stringify(trip.trip)
    )

    sessionStorage.setItem(
      'spotterroute-results',
      JSON.stringify(trip.results)
    )

    navigate('/route-analysis')
  }

  const formatDate = (date: string) => {
    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Date unavailable'
    }

    return parsedDate.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const stats = [
    {
      title: 'Route Options',
      value: 'Up to 3',
      description: 'Primary route and available alternatives',
      icon: Route,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Weather Factors',
      value: '03',
      description: 'Wind, rainfall and snowfall',
      icon: CloudSun,
      color: 'bg-violet-50 text-violet-600',
    },
    {
      title: 'Forecast Window',
      value: '48 Hrs',
      description: 'Weather forecast coverage',
      icon: Clock3,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Checkpoint Intervals',
      value: '10 / 25 / 50',
      description: 'Available intervals in miles',
      icon: MapPin,
      color: 'bg-orange-50 text-orange-600',
    },
  ]

  const features = [
    {
      icon: Route,
      title: 'Smart Route Planning',
      description:
        'Generate multiple route options between your origin and destination to compare available truck journeys.',
      color: 'bg-blue-50 text-blue-600',
      hover: 'group-hover:bg-blue-600',
      label: 'Multiple Route Options',
    },
    {
      icon: CloudSun,
      title: 'Weather Forecast',
      description:
        'Check weather conditions at different checkpoints using estimated truck arrival times.',
      color: 'bg-violet-50 text-violet-600',
      hover: 'group-hover:bg-violet-600',
      label: 'Checkpoint Weather',
    },
    {
      icon: ShieldCheck,
      title: 'Weather Risk Analysis',
      description:
        'Analyze wind speed, rainfall and snowfall to identify different levels of driving risk.',
      color: 'bg-emerald-50 text-emerald-600',
      hover: 'group-hover:bg-emerald-600',
      label: 'Risk Assessment',
    },
    {
      icon: Weight,
      title: 'Load-Aware Safety',
      description:
        'Evaluate weather risks based on truck load weight and identify potentially unsafe conditions.',
      color: 'bg-orange-50 text-orange-600',
      hover: 'group-hover:bg-orange-600',
      label: 'Load-Based Evaluation',
    },
    {
      icon: Navigation,
      title: 'Best Route Recommendation',
      description:
        'Compare severe-risk miles, high-risk miles, average risk and travel time to recommend a safer route.',
      color: 'bg-indigo-50 text-indigo-600',
      hover: 'group-hover:bg-indigo-600',
      label: 'Smart Recommendation',
    },
    {
      icon: Map,
      title: 'Weather Heatmap',
      description:
        'Visualize route conditions and weather risks along the corridor with an interactive map and forecast timeline.',
      color: 'bg-rose-50 text-rose-600',
      hover: 'group-hover:bg-rose-600',
      label: 'Interactive Map',
    },
  ]

  const steps = [
    {
      number: '01',
      icon: MapPin,
      title: 'Enter Trip Details',
      description:
        'Choose your origin, destination, departure date, time and truck load weight.',
    },
    {
      number: '02',
      icon: Activity,
      title: 'Analyze Routes & Weather',
      description:
        'Explore route options, checkpoint weather conditions and load-aware risks.',
    },
    {
      number: '03',
      icon: ShieldCheck,
      title: 'Choose a Safer Route',
      description:
        'Compare route risk summaries and follow the recommended route for your journey.',
    },
  ]

  const quickActions = [
    {
      to: '/plan-trip',
      icon: MapPin,
      title: 'Plan a Trip',
      description: 'Find safer truck routes',
      color: 'bg-blue-50 text-blue-600',
    },
    {
      to: '/route-analysis',
      icon: Route,
      title: 'Route Analysis',
      description: 'Compare route safety',
      color: 'bg-violet-50 text-violet-600',
    },
    {
      to: '/weather',
      icon: CloudSun,
      title: 'Weather Forecast',
      description: 'Explore weather conditions',
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      to: '/about',
      icon: Activity,
      title: 'About Project',
      description: 'Learn how SpotterRoute works',
      color: 'bg-orange-50 text-orange-600',
    },
  ]

  return (
    <div className="space-y-14 pb-10">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-slate-950 shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-950 to-violet-950" />

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-[100px]" />

        <div className="absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-violet-500/20 blur-[100px]" />

        <div className="relative grid items-center gap-10 px-6 py-12 sm:px-10 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:px-16 lg:py-20">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-4 py-2 text-xs font-semibold tracking-wider text-blue-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              WEATHER-AWARE TRUCK ROUTING
            </div>

            <h1 className="mt-7 max-w-2xl text-4xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your Journey
              <span className="mt-2 block bg-gradient-to-r from-blue-300 via-sky-300 to-violet-300 bg-clip-text text-transparent">
                at a Glance.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-8 text-slate-300 sm:text-base">
              Plan safer truck journeys with intelligent route analysis,
              weather forecasts and load-aware risk assessment. Make better
              travel decisions before hitting the road.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/plan-trip"
                className="group inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-950/30 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                Plan Your Trip
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>

              <Link
                to="/weather"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition duration-300 hover:-translate-y-1 hover:bg-white/10"
              >
                <CloudSun size={17} />
                Explore Weather
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-400">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400" />
                Multiple Route Options
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400" />
                Weather Risk Analysis
              </span>
            </div>
          </div>

          <div className="relative mx-auto flex h-72 w-full max-w-md items-center justify-center sm:h-96">
            <div className="absolute h-64 w-64 rounded-full border border-blue-300/15 sm:h-80 sm:w-80" />

            <div className="absolute h-48 w-48 rounded-full border border-violet-300/20 sm:h-60 sm:w-60" />

            <div className="absolute h-36 w-36 rounded-full border border-dashed border-blue-300/30 sm:h-44 sm:w-44" />

            <div className="absolute left-2 top-10 rounded-2xl border border-white/10 bg-white/10 p-4 shadow-xl backdrop-blur-xl sm:left-3">
              <CloudSun size={27} className="text-sky-300" />
              <p className="mt-2 text-xs font-semibold text-blue-100">
                Weather
              </p>
            </div>

            <div className="absolute bottom-8 right-2 rounded-2xl border border-white/10 bg-white/10 p-4 shadow-xl backdrop-blur-xl sm:right-0">
              <Navigation size={26} className="text-violet-300" />
              <p className="mt-2 text-xs font-semibold text-violet-100">
                Safe Route
              </p>
            </div>

            <div className="absolute right-2 top-8 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-300 sm:right-4">
              Smart Routing
            </div>

            <div className="relative z-10 flex h-32 w-32 items-center justify-center rounded-[2rem] border border-white/20 bg-gradient-to-br from-white/15 to-white/5 text-7xl shadow-2xl shadow-blue-950/50 backdrop-blur-xl sm:h-40 sm:w-40 sm:text-8xl">
              🚛
            </div>

            <div className="absolute bottom-8 left-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-2 text-xs font-semibold text-blue-200 sm:left-4">
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-blue-400" />
              Route Intelligence
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-600">
              <Sparkles size={15} />
              At a Glance
            </div>

            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Dashboard Overview
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Everything you need to plan and evaluate a safer truck journey.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            <Activity size={14} />
            Smart Routing System
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon

            return (
              <div
                key={stat.title}
                className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/50"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.color}`}
                  >
                    <Icon size={23} />
                  </div>

                  <ArrowRight
                    size={17}
                    className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-500"
                  />
                </div>

                <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
                  {stat.value}
                </h3>

                <p className="mt-1 text-sm font-semibold text-slate-700">
                  {stat.title}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {stat.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-600">
              <History size={15} />
              Your Journey Records
            </div>

            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Previous Trips
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Revisit your previous route analyses anytime.
            </p>
          </div>

          {tripHistory.length > 0 && (
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
              <History size={14} />
              {tripHistory.length} Saved {tripHistory.length === 1 ? 'Trip' : 'Trips'}
            </span>
          )}
        </div>

        {tripHistory.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Route size={30} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              No Previous Trips Yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Your completed route analyses will appear here. Plan your
              first trip to start building your journey history.
            </p>

            <Link
              to="/plan-trip"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <MapPin size={16} />
              Plan Your First Trip
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {visibleTrips.map((item) => (
                <div
                  key={item.id}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/50"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                      <Route size={13} />
                      Route Analysis
                    </span>

                    <span className="text-xs font-medium text-slate-400">
                      #{item.id.toString().slice(-6)}
                    </span>
                  </div>

                  <div className="mt-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <MapPin size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Origin
                        </p>

                        <p className="mt-1 break-words text-sm font-bold text-slate-800">
                          {item.trip.origin}
                        </p>
                      </div>
                    </div>

                    <div className="ml-4 h-4 border-l-2 border-dashed border-slate-200" />

                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                        <Navigation size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Destination
                        </p>

                        <p className="mt-1 break-words text-sm font-bold text-slate-800">
                          {item.trip.destination}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center gap-2 text-slate-400">
                        <CalendarDays size={14} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Departure
                        </span>
                      </div>

                      <p className="mt-2 text-xs font-bold text-slate-700">
                        {formatDate(item.trip.departureDateTime)}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center gap-2 text-slate-400">
                        <Weight size={14} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Truck Load
                        </span>
                      </div>

                      <p className="mt-2 text-xs font-bold text-slate-700">
                        {item.trip.loadWeight.toLocaleString()} lbs
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Saved On
                      </p>

                      <p className="mt-1 text-xs font-semibold text-slate-600">
                        {formatDate(item.savedAt)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleViewTrip(item)}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      <Eye size={15} />
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {tripHistory.length > 3 && (
              <div className="mt-7 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllTrips(!showAllTrips)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 shadow-sm transition duration-300 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  {showAllTrips ? (
                    <>
                      See Less
                      <ChevronUp size={17} />
                    </>
                  ) : (
                    <>
                      See More ({tripHistory.length - 3} more)
                      <ChevronDown size={17} />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <section>
        <div className="mb-7 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold tracking-wider text-blue-700">
            <Sparkles size={14} />
            POWERFUL FEATURES
          </span>

          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Everything You Need for Safer Journeys
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-500">
            Explore how SpotterRoute combines intelligent routing, weather
            insights and safety analysis to support better driving decisions.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon

            return (
              <div
                key={feature.title}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/50"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.color} transition duration-300 ${feature.hover} group-hover:text-white`}
                >
                  <Icon size={23} />
                </div>

                <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {feature.description}
                </p>

                <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-blue-600">
                  <CheckCircle2 size={14} />
                  {feature.label}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-4 py-2 text-xs font-bold tracking-wider text-violet-700">
            <Activity size={15} />
            HOW IT WORKS
          </span>

          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Your Journey to Safer Driving
          </h2>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            From trip planning to route recommendations, SpotterRoute makes
            safer journey planning simple.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon

            return (
              <div key={step.number} className="relative text-center">
                {index !== 2 && (
                  <div className="absolute left-[65%] top-9 hidden w-[70%] border-t-2 border-dashed border-blue-200 md:block" />
                )}

                <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-blue-200/60 transition duration-300 hover:-translate-y-1">
                  <Icon size={31} />
                </div>

                <span className="mt-5 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-bold tracking-wider text-slate-600">
                  STEP {step.number}
                </span>

                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {step.title}
                </h3>

                <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-slate-500">
                  {step.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-600">
            <Navigation size={15} />
            Get Started
          </div>

          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Explore SpotterRoute
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Everything you need is just one click away.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon

            return (
              <Link
                key={action.title}
                to={action.to}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${action.color} transition duration-300 group-hover:scale-110`}
                >
                  <Icon size={23} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-800">
                    {action.title}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {action.description}
                  </p>
                </div>

                <ArrowRight
                  size={17}
                  className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-600"
                />
              </Link>
            )
          })}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 px-7 py-10 text-white shadow-xl sm:px-10 sm:py-12">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

        <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-violet-300/20 blur-3xl" />

        <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-blue-100">
              <Truck size={17} />
              PLAN YOUR NEXT JOURNEY
            </div>

            <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">
              Ready for a Safer Journey?
            </h2>

            <p className="mt-3 text-sm leading-7 text-blue-100">
              Enter your trip details, compare route conditions and discover
              a safer way to plan your truck journey.
            </p>
          </div>

          <Link
            to="/plan-trip"
            className="group inline-flex shrink-0 items-center gap-3 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-blue-700 shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-blue-50"
          >
            Get Started
            <ArrowRight
              size={17}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-7">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-900">
            Weather Conditions We Analyze
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Three important weather factors considered during route safety
            assessment.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Wind size={22} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Wind Analysis
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Monitor wind speed risks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <CloudRain size={22} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Rainfall Analysis
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Evaluate rainfall conditions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
              <Snowflake size={22} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Snowfall Analysis
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Identify snowfall hazards
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-5 py-5 text-center sm:flex-row">
        <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />

        <p className="text-sm font-medium leading-6 text-emerald-800">
          SpotterRoute helps make truck journeys more informed through
          weather-aware route planning and safety analysis.
        </p>
      </section>
    </div>
  )
}

export default Dashboard
