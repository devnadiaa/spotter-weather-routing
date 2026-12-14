# 🚛 SpotterRoute
### Weather-Aware Truck Routing System

**Plan Smarter. Drive Safer.**

SpotterRoute is a weather-aware truck routing application that helps truck drivers evaluate route safety by analyzing weather conditions, vehicle load weight, and estimated travel time.

It combines truck route planning with weather intelligence to help drivers compare available routes and identify safer travel options.

---

## ✨ Features

### 🗺️ Truck Route Planning
- Enter origin and destination.
- Select departure date and time.
- Specify truck load weight.
- Generate up to three available truck route options.
- View route distance and estimated travel time.

### 🌦️ Weather Risk Analysis
- Analyze wind speed, rainfall, and snowfall.
- Evaluate weather conditions at route checkpoints.
- Apply load-based safety rules.
- Identify Low, Moderate, High, Severe, and No Travel risk levels.

### 🛣️ Intelligent Route Recommendation
Routes are evaluated and ranked using:
1. Fewest Severe-risk miles.
2. Fewest High-risk miles.
3. Lowest average weather risk.
4. Shortest estimated travel time.

### 📍 Weather Checkpoints
- Select checkpoint intervals of 10, 25, or 50 miles.
- Evaluate weather conditions along the route.
- Estimate weather conditions using checkpoint arrival times.

### ⏱️ 48-Hour Weather Forecast
- Explore hourly weather forecasts.
- Navigate forecast hours using an interactive slider.
- View temperature, wind, rainfall, snowfall, and risk information.

### 📊 Dashboard & Interactive Map
- View route planning information.
- Explore route options on an interactive map.
- View route checkpoints and weather risk information.
- Access a responsive dashboard interface.

---

## 🌡️ Weather Risk Assessment

SpotterRoute uses predefined thresholds to evaluate weather-related driving risks.

| Risk Level | Wind Speed | Rainfall | Snowfall |
|---|---:|---:|---:|
| Low | < 25 mph | < 0.10 in | < 0.5 in |
| Moderate | 25–34 mph | 0.10–0.25 in | 0.5–1.0 in |
| High | 35–44 mph | 0.25–0.50 in | 1.0–2.0 in |
| Severe | 45–54 mph | 0.50–1.00 in | 2.0–3.0 in |
| No Travel | ≥ 55 mph | > 1.00 in | > 3.00 in |

### Load-Based Safety Rules

Additional wind-risk rules consider truck load weight:

- Wind speed ≥ 55 mph: No Travel.
- Wind speed 45–54 mph with load above 30,000 lbs: No Travel.
- Wind speed 35–44 mph with load above 40,000 lbs: Severe.

The overall weather risk is determined by the highest risk level among the evaluated weather conditions.

---

## 🧰 Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Map | Leaflet, React Leaflet |
| Icons | Lucide React |
| Backend | Python, Django |
| API Framework | Django REST Framework |
| Route API | TomTom Routing API |
| Weather API | Open-Meteo |

---

## 🏗️ Project Architecture

```text
spotter-weather-routing/
│
├── backend/
│   ├── config/
│   │
│   ├── routing/
│   │   ├── migrations/
│   │   ├── risk_engine.py
│   │   ├── route_analysis_service.py
│   │   ├── tomtom_service.py
│   │   ├── weather_service.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── tests.py
│   │
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   │
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

- Python
- Node.js
- npm
- TomTom API Key

### 1. Clone the Repository

```bash
git clone https://github.com/devnadiaa/spotter-weather-routing.git
cd spotter-weather-routing
```

### 2. Backend Installation

```bash
cd backend
python -m venv venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Create a `.env` file inside the `backend` directory:

```env
TOMTOM_API_KEY=your_tomtom_api_key
DJANGO_SECRET_KEY=your_django_secret_key
DEBUG=True
```

Run migrations:

```bash
python manage.py migrate
```

Start Django:

```bash
python manage.py runserver
```

Backend address:

`http://127.0.0.1:8000`

### 3. Frontend Installation

Open a separate terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend address:

`http://localhost:5173`

---

## 🔌 Backend API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/` | Backend home endpoint |
| POST | `/api/routes/` | Generate and analyze routes |
| POST | `/api/risk/` | Calculate weather risk |
| POST | `/api/weather/` | Retrieve checkpoint weather forecasts |

---

## 🧪 Project Validation

The following checks have been completed during development:

- Frontend ESLint validation.
- Frontend production build.
- Django system check.
- Python dependency validation.

---

## 🎯 Project Goal

SpotterRoute aims to make truck journey planning more informed and safety-focused by combining route information, weather forecasts, checkpoint analysis, and load-aware risk assessment.

Instead of considering travel distance alone, it evaluates weather-related risks along available routes to help drivers make better travel decisions.

---

<div align="center">

### SpotterRoute

**Plan Smarter. Drive Safer.**

Weather Intelligence for Safer Truck Journeys.

</div>