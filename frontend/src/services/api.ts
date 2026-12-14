const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'
).replace(/\/$/, '')

export interface TripRequest {
  origin: string
  destination: string
  departureDateTime: string
  loadWeight: number
  checkpointInterval: number
}

export interface RouteAnalysisResponse {
  success: boolean
  message: string
  load_weight: number
  checkpoint_interval: number
  total_routes: number
  recommended_route: string
  data: {
    origin: unknown
    destination: unknown
    routes: Record<string, unknown>[]
  }
}

export interface WeatherCheckpoint {
  checkpoint_number: number
  distance_miles: number
  latitude: number
  longitude: number
}

export interface WeatherForecastHour {
  time: string
  temperature: number
  wind_speed: number
  rainfall: number
  snowfall: number
  overall_risk: string
  risk_details: {
    wind: string
    rainfall: string
    snowfall: string
  }
}

export interface WeatherForecastResult {
  checkpoint_number: number
  distance_miles: number
  latitude: number
  longitude: number
  timezone?: string
  forecast: WeatherForecastHour[]
}

export interface WeatherForecastResponse {
  success: boolean
  message: string
  load_weight: number
  forecast_hours: number
  departure_time: string
  origin_timezone?: string
  data: WeatherForecastResult[]
}

export const calculateRoutes = async (
  tripData: TripRequest
): Promise<RouteAnalysisResponse> => {
  const response = await fetch(`${API_BASE_URL}/routes/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      origin: tripData.origin,
      destination: tripData.destination,
      departure_time: tripData.departureDateTime,
      load_weight: tripData.loadWeight,
      checkpoint_interval: tripData.checkpointInterval,
    }),
  })

  const result = await response.json()

  if (response.ok === false) {
    throw new Error(result.message || 'Unable to generate routes.')
  }

  return result as RouteAnalysisResponse
}

export const getWeatherForecast = async (
  checkpoints: WeatherCheckpoint[],
  loadWeight: number,
  departureTime: string
): Promise<WeatherForecastResponse> => {
  const response = await fetch(`${API_BASE_URL}/weather/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      checkpoints,
      load_weight: loadWeight,
      departure_time: departureTime,
    }),
  })

  const result = await response.json()

  if (response.ok === false) {
    throw new Error(result.message || 'Unable to load weather forecast.')
  }

  return result as WeatherForecastResponse
}