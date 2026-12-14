import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import PlanTrip from './pages/PlanTrip'
import RouteAnalysis from './pages/RouteAnalysis'
import WeatherForecast from './pages/WeatherForecast'
import About from './pages/About'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-800">
        <Navbar />

        <main className="mx-auto max-w-[1600px] px-5 py-8 lg:px-8">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/plan-trip" element={<PlanTrip />} />
            <Route path="/route-analysis" element={<RouteAnalysis />} />
            <Route path="/weather" element={<WeatherForecast />} />
            <Route path="/about" element={<About />} />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
