import { useState } from 'react'

interface TripFormProps {
  isLoading: boolean
  onSubmit: (tripData: {
    origin: string
    destination: string
    departureDateTime: string
    loadWeight: number
    checkpointInterval: number
  }) => void
}

function TripForm({ onSubmit, isLoading }: TripFormProps) {
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [departureDateTime, setDepartureDateTime] = useState('')
  const [loadWeight, setLoadWeight] = useState('')
  const [checkpointInterval, setCheckpointInterval] = useState('25')

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    onSubmit({
      origin,
      destination,
      departureDateTime,
      loadWeight: Number(loadWeight),
      checkpointInterval: Number(checkpointInterval),
    })
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">
          Plan Your Trip
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Enter your trip details to find the safest truck routes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Origin
          </label>

          <input
            type="text"
            value={origin}
            onChange={(event) => setOrigin(event.target.value)}
            placeholder="Enter starting location"
            required
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Destination
          </label>

          <input
            type="text"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="Enter destination"
            required
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Departure Date & Time
          </label>

          <input
            type="datetime-local"
            value={departureDateTime}
            onChange={(event) => setDepartureDateTime(event.target.value)}
            required
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Load Weight (lbs)
          </label>

          <input
            type="number"
            min="1"
            value={loadWeight}
            onChange={(event) => setLoadWeight(event.target.value)}
            placeholder="Enter truck load weight"
            required
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Weather Checkpoint Interval
          </label>

          <select
            value={checkpointInterval}
            onChange={(event) => setCheckpointInterval(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="10">Every 10 miles</option>
            <option value="25">Every 25 miles</option>
            <option value="50">Every 50 miles</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:from-blue-700 hover:to-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? 'Analyzing Routes...' : 'Find Safest Routes'}
        </button>
      </form>
    </section>
  )
}

export default TripForm