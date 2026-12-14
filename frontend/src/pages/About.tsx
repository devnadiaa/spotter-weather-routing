import {
  ArrowRight,
  Cloud,
  Compass,
  Gauge,
  MapPin,
  ShieldCheck,
  Truck,
  Wind,
  Zap,
  Route,
  Target,
  Clock3,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const capabilities = [
  {
    icon: Route,
    title: 'Smart Route Analysis',
    description:
      'Compare multiple route options and evaluate their travel time, distance, and weather-related risks.',
    color: 'from-blue-500 to-cyan-500',
  },
  {
    icon: Cloud,
    title: 'Weather Intelligence',
    description:
      'Monitor wind, rainfall, and snowfall conditions along your planned truck journey.',
    color: 'from-violet-500 to-purple-500',
  },
  {
    icon: ShieldCheck,
    title: 'Risk Assessment',
    description:
      'Classify weather conditions into safety levels using predefined thresholds and truck load rules.',
    color: 'from-emerald-500 to-teal-500',
  },
  {
    icon: Target,
    title: 'Safer Recommendations',
    description:
      'Identify the most suitable route by prioritizing safety risks before travel time.',
    color: 'from-orange-500 to-amber-500',
  },
]

const steps = [
  {
    number: '01',
    title: 'Plan Your Journey',
    description:
      'Enter your starting point, destination, departure time, load weight, and checkpoint interval.',
    icon: MapPin,
  },
  {
    number: '02',
    title: 'Analyze Weather',
    description:
      'Evaluate forecast conditions at geographic checkpoints along the available routes.',
    icon: Wind,
  },
  {
    number: '03',
    title: 'Evaluate Safety',
    description:
      'Calculate weather risk levels and apply additional safety rules based on truck load weight.',
    icon: Gauge,
  },
  {
    number: '04',
    title: 'Choose Your Route',
    description:
      'Compare route alternatives and identify the recommended option based on safety priorities.',
    icon: Compass,
  },
]

function About() {
  return (
    <div className="space-y-20 pb-12">
      <section className="relative overflow-hidden rounded-[32px] bg-slate-950 px-7 py-16 text-white shadow-2xl sm:px-12 lg:px-16 lg:py-24">
        <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-blue-600/30 blur-[100px]" />
        <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-violet-600/20 blur-[100px]" />

        <div className="relative grid items-center gap-14 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-2 text-xs font-bold tracking-[0.2em] text-blue-300">
              <Zap size={14} />
              ABOUT SPOTTERROUTE
            </span>

            <h1 className="mt-7 text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Moving Freight.
              <span className="block bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
                Reducing Risk.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              SpotterRoute is a weather-aware truck routing platform concept
              designed to help drivers evaluate road journey conditions,
              understand weather risks, and make more informed route decisions.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/plan-trip"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-1 hover:bg-blue-500"
              >
                Plan Your Trip
                <ArrowRight size={17} />
              </Link>

              <Link
                to="/route-analysis"
                className="rounded-xl border border-white/20 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Explore Route Analysis
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-5 rounded-full bg-blue-500/20 blur-3xl" />

            <div className="relative rounded-[28px] border border-white/10 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl sm:p-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-sm font-bold text-white">
                    Journey Intelligence
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Weather-aware planning
                  </p>
                </div>

                <div className="rounded-xl bg-blue-500/20 p-3 text-blue-300">
                  <Truck size={25} />
                </div>
              </div>

              <div className="my-8 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-blue-500/20 p-3 text-blue-300">
                    <MapPin size={21} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Route Planning</p>
                    <p className="mt-1 font-bold">Journey Coordinates</p>
                  </div>
                </div>

                <div className="ml-6 h-8 border-l-2 border-dashed border-blue-400/50" />

                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-violet-500/20 p-3 text-violet-300">
                    <Cloud size={21} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Weather Monitoring</p>
                    <p className="mt-1 font-bold">Multi-Condition Analysis</p>
                  </div>
                </div>

                <div className="ml-6 h-8 border-l-2 border-dashed border-violet-400/50" />

                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-emerald-500/20 p-3 text-emerald-300">
                    <ShieldCheck size={21} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Safety Evaluation</p>
                    <p className="mt-1 font-bold">Risk-Aware Decisions</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-blue-400/20 bg-blue-500/10 p-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="text-blue-300" size={20} />
                  <p className="text-sm font-semibold text-blue-100">
                    Safety comes first on every journey.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-extrabold tracking-[0.2em] text-blue-600">
            OUR PURPOSE
          </span>

          <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Why SpotterRoute?
          </h2>

          <p className="mt-5 text-base leading-8 text-slate-500">
            Weather conditions can change throughout a journey. Strong winds,
            heavy rainfall, and snowfall may create additional challenges for
            heavy trucks. SpotterRoute aims to bring route information and
            weather intelligence together to support safer transportation
            decisions.
          </p>
        </div>
      </section>

      <section>
        <div className="mb-10 text-center">
          <span className="text-xs font-extrabold tracking-[0.2em] text-blue-600">
            PLATFORM CAPABILITIES
          </span>

          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Intelligence Behind Every Journey
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-slate-500">
            Explore the key capabilities designed to make truck journey
            planning more informed and safety-focused.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {capabilities.map((item) => {
            const Icon = item.icon

            return (
              <div
                key={item.title}
                className="group rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5"
              >
                <div
                  className={`inline-flex rounded-2xl bg-gradient-to-br ${item.color} p-4 text-white shadow-lg`}
                >
                  <Icon size={25} />
                </div>

                <h3 className="mt-6 text-lg font-extrabold text-slate-900">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {item.description}
                </p>

                <div className="mt-6 flex items-center gap-2 text-sm font-bold text-blue-600 opacity-0 transition group-hover:opacity-100">
                  Explore capability
                  <ArrowRight size={15} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="rounded-[32px] bg-gradient-to-br from-blue-50 via-white to-violet-50 px-7 py-14 sm:px-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-extrabold tracking-[0.2em] text-blue-600">
            HOW IT WORKS
          </span>

          <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            From Planning to Safer Decisions
          </h2>

          <p className="mt-4 leading-7 text-slate-500">
            A structured approach to evaluating routes, weather conditions,
            and truck-specific safety risks.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {steps.map((step) => {
            const Icon = step.icon

            return (
              <div
                key={step.number}
                className="flex gap-5 rounded-2xl border border-white bg-white/80 p-6 shadow-sm backdrop-blur transition hover:shadow-lg"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
                  <Icon size={25} />
                </div>

                <div>
                  <p className="text-xs font-black tracking-widest text-blue-600">
                    STEP {step.number}
                  </p>

                  <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                    {step.title}
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-slate-500">
                    {step.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <Clock3 className="text-blue-600" size={28} />
            <h3 className="mt-5 font-extrabold text-slate-900">
              Time-Aware Planning
            </h3>
            <p className="mt-2 text-sm leading-7 text-slate-500">
              Consider departure time and estimated arrival times when
              evaluating weather conditions.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <Truck className="text-violet-600" size={28} />
            <h3 className="mt-5 font-extrabold text-slate-900">
              Load-Aware Assessment
            </h3>
            <p className="mt-2 text-sm leading-7 text-slate-500">
              Apply truck load weight rules to identify additional weather
              safety concerns.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <ShieldCheck className="text-emerald-600" size={28} />
            <h3 className="mt-5 font-extrabold text-slate-900">
              Safety-First Approach
            </h3>
            <p className="mt-2 text-sm leading-7 text-slate-500">
              Prioritize severe and high-risk conditions when comparing route
              alternatives.
            </p>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[32px] bg-slate-950 px-7 py-14 text-center text-white sm:px-12">
        <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full bg-blue-600/30 blur-[90px]" />
        <div className="absolute -bottom-28 -right-20 h-64 w-64 rounded-full bg-violet-600/30 blur-[90px]" />

        <div className="relative">
          <span className="text-xs font-bold tracking-[0.2em] text-blue-300">
            YOUR NEXT JOURNEY STARTS HERE
          </span>

          <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-black leading-tight sm:text-4xl">
            Plan Smarter.
            <span className="text-blue-400"> Travel Safer.</span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl leading-7 text-slate-300">
            Explore weather-aware route planning and make safety a priority
            before your next truck journey.
          </p>

          <Link
            to="/plan-trip"
            className="mt-8 inline-flex items-center gap-3 rounded-xl bg-blue-600 px-7 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-1 hover:bg-blue-500"
          >
            Start Planning
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  )
}

export default About