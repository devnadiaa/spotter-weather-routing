import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Route,
  CloudSun,
  ShieldCheck,
  ArrowDown,
  MapPin,
  CheckCircle2,
} from 'lucide-react'
import TripForm from '../components/TripForm'
import { calculateRoutes } from '../services/api'

interface TripData {
  origin: string
  destination: string
  departureDateTime: string
  loadWeight: number
  checkpointInterval: number
}

function PlanTrip() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleTripSubmit = async (tripData: TripData) => {
    setIsLoading(true)
    setError('')

    try {
      const result = await calculateRoutes(tripData)

      if (result.success === false) {
        throw new Error(result.message || 'Route analysis failed.')
      }

      sessionStorage.setItem(
        'spotterroute-trip',
        JSON.stringify(tripData)
      )

      sessionStorage.setItem(
        'spotterroute-results',
        JSON.stringify(result)
      )

      const storedHistory = localStorage.getItem(
        'spotterroute-trip-history'
      )

      let tripHistory: {
        id: number
        savedAt: string
        trip: TripData
        results: typeof result
      }[] = []

      try {
        const parsedHistory = storedHistory
          ? JSON.parse(storedHistory)
          : []

        if (Array.isArray(parsedHistory)) {
          tripHistory = parsedHistory
        }
      } catch {
        tripHistory = []
      }

      const newTrip = {
        id: Date.now(),
        savedAt: new Date().toISOString(),
        trip: tripData,
        results: result,
      }

      const updatedHistory = [
        newTrip,
        ...tripHistory.filter(
          (item) =>
            JSON.stringify(item.trip) !== JSON.stringify(tripData)
        ),
      ].slice(0, 20)

      localStorage.setItem(
        'spotterroute-trip-history',
        JSON.stringify(updatedHistory)
      )

      navigate('/route-analysis')
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const steps = [
    {
      number: '01',
      title: 'Enter Trip Details',
      description:
        'Set your origin, destination, departure time and truck load.',
      color: 'bg-blue-100 text-blue-700',
    },
    {
      number: '02',
      title: 'Analyze Weather',
      description:
        'Evaluate weather conditions along the available routes.',
      color: 'bg-violet-100 text-violet-700',
    },
    {
      number: '03',
      title: 'Find Safer Routes',
      description:
        'Compare risk levels and travel times to choose a safer journey.',
      color: 'bg-emerald-100 text-emerald-700',
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-10 pb-10">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#07152f] via-[#102c60] to-[#31236b] px-6 py-12 text-white shadow-xl sm:px-10 sm:py-16 lg:px-16">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-[100px]" />

        <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-violet-500/25 blur-[110px]" />

        <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:40px_40px]" />

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-4 py-2 text-xs font-bold tracking-[0.16em] text-blue-200 shadow-sm backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            SMART TRIP PLANNING
          </div>

          <h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Plan Your Journey.
            <span className="mt-2 block bg-gradient-to-r from-sky-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
              Prioritize Safety.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-blue-100/75 sm:text-base">
            Plan smarter journeys with weather-aware route analysis.
            Evaluate road conditions, truck load restrictions, and
            travel risks before hitting the road.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="group rounded-2xl border border-white/10 bg-white/[0.07] p-5 text-left backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-blue-300/40 hover:bg-white/[0.12]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-400/15 text-blue-300">
                <Route size={23} />
              </div>
              <p className="mt-4 text-sm font-bold text-white">
                Route Planning
              </p>
              <p className="mt-1 text-xs leading-5 text-blue-100/60">
                Compare multiple route options.
              </p>
            </div>

            <div className="group rounded-2xl border border-white/10 bg-white/[0.07] p-5 text-left backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-sky-300/40 hover:bg-white/[0.12]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300">
                <CloudSun size={23} />
              </div>
              <p className="mt-4 text-sm font-bold text-white">
                Weather Analysis
              </p>
              <p className="mt-1 text-xs leading-5 text-blue-100/60">
                Check forecast along your journey.
              </p>
            </div>

            <div className="group rounded-2xl border border-white/10 bg-white/[0.07] p-5 text-left backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-violet-300/40 hover:bg-white/[0.12]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-400/15 text-violet-300">
                <ShieldCheck size={23} />
              </div>
              <p className="mt-4 text-sm font-bold text-white">
                Safety Assessment
              </p>
              <p className="mt-1 text-xs leading-5 text-blue-100/60">
                Evaluate weather and truck load risks.
              </p>
            </div>
          </div>

          <div className="mt-9 flex items-center justify-center gap-2 text-xs font-medium text-blue-200/60">
            <ArrowDown size={15} />
            Start planning your trip
          </div>
        </div>
      </section>

      <section className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="mb-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              <MapPin size={15} />
              Trip Configuration
            </div>

            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Journey Details
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-7 text-slate-500">
              Provide your journey information to analyze available
              routes, weather conditions, and truck load risks.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-7">
            <TripForm
              onSubmit={handleTripSubmit}
              isLoading={isLoading}
            />
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-800">
                Route Analysis Failed
              </p>
              <p className="mt-1 text-sm leading-6 text-red-700">
                {error}
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Route size={22} />
              </div>

              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                3 Simple Steps
              </span>
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              How It Works
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              A simple process to plan a safer truck journey.
            </p>

            <div className="mt-6 space-y-6">
              {steps.map((step) => (
                <div key={step.number} className="flex gap-4">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${step.color}`}
                  >
                    {step.number}
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-800">
                      {step.title}
                    </h4>

                    <p className="mt-1 text-xs leading-6 text-slate-500">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-violet-50 p-6">
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-blue-200/30 blur-2xl" />

            <div className="relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                <ShieldCheck size={21} />
              </div>

              <p className="mt-5 text-xs font-bold uppercase tracking-wider text-blue-700">
                Safety First
              </p>

              <h3 className="mt-2 text-xl font-extrabold text-slate-900">
                Every Mile Matters.
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Weather conditions and truck load both matter when choosing
                a safe route. SpotterRoute considers these factors to help
                identify safer journeys.
              </p>

              <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 size={15} />
                Weather-Aware Route Planning
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Make informed travel decisions with route-specific weather
                forecasts and load-aware risk assessment.
              </p>
            </div>
          </div>
        </aside>
      </section>
    </div>
  )
}

export default PlanTrip