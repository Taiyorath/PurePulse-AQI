# PurePulse — Hyperlocal Air Quality & Health Intelligence

PurePulse is a real-time air quality intelligence and personalized respiratory health web platform built with React, TypeScript, Tailwind CSS, Leaflet, TensorFlow.js, Firebase, OpenWeather Air Pollution APIs, Open-Meteo, and Groq AI.

It unifies live global air pollution telemetry, 4-day hourly forecasts, historical AQI trajectories, interactive GIS monitoring grids, 3D cigarette smoke-toxicity and respiratory risk models, University of Chicago AQLI life-expectancy projections, and AI-synthesized preventive health briefings in a responsive light/dark interface.

---

## Key Features

- **Real-Time Air Pollution Pipeline (`OpenWeatherService`, `LocationService`, `RealTimeAPIService`)**
  - Integrates the **OpenWeather Air Pollution API** (`air_pollution`, `air_pollution/forecast`, `air_pollution/history`) across the 1–5 OpenWeather scale (`Good`, `Fair`, `Moderate`, `Poor`, `Very Poor`) and all eight tracked pollutants (`PM2.5`, `PM10`, `O3`, `NO2`, `SO2`, `CO`, `NO`, `NH3`).
  - Automatically falls back to live/hourly/historical **Open-Meteo** air quality feeds and **WAQI/AQICN** station feeds when an OpenWeather API key is not configured, and supports runtime OpenWeather API key entry directly from the **OWM Key** button in the top bar.
- **Groq AI Forecast & Health Synthesis (`GroqAIService`)**
  - Generates natural-language air quality forecast briefings (`RealTimeMLDashboard`), preventive epidemiological summaries (`FutureHealthAdvisory`), and interactive health Q&A tailored to live pollutant readings and respiratory profiles.
- **Interactive GIS Hotspot Map & 3D Health Visualizations (`LiveAQIMap`, `SmokeToxicityCard`, `HealthAvatar3D`)**
  - **Real-Time GIS Monitoring Grid** powered by Leaflet with switchable **Clean (Esri)**, **Street (OSM)**, **Satellite**, and **Dark** base layers.
  - **Smoke Toxicity Equivalent** card modeling the Berkeley Earth `22 μg/m³ PM2.5 ≈ 1 cigarette/day` ratio with interactive mitigation shield toggles (`HEPA Purifier`, `Car Cabin Filter`, `N95 Respirator`, `Stay Indoors`).
  - **Reactive 3D Health Avatar** that adapts breathing rate and visual severity across conditions (`Asthma`, `Heart Issues`, `Allergies`, `Sinus`, `Cold/Flu`, `COPD`).
- **ML Forecasting & Spatial Risk Analysis (`MLForecastingEngine`, `SpatialRiskMapper`)**
  - Browser-side forecasting (`6h`, `12h`, `24h` horizons), confidence scoring, anomaly detection, and station-by-station breakdowns.
- **Future Health Advisory (`FutureHealthAdvisory`)**
  - Projects `5`, `10`, `15`, and `20`-year AQLI life-expectancy impact, unhealthy exposure days (`AQI > 100`), cardiovascular risk shift, biological pollutant latency effects, and 2035 climate scenarios.
- **Live Air Quality News (`AirQualityNews`)**
  - Aggregates environmental RSS articles and educational respiratory health videos with category filters (`All`, `Articles`, `Videos`).
- **Authentication, Personalized Profiles & Mobile-First Design (`AuthPage`, `Dashboard`, `AppShell`)**
  - Firebase Authentication (Google Sign-In + Email/Password), Firestore user health profiles, light/dark themes, quick city switching (`Mysuru`, `Bangalore`, `Delhi`, `Mumbai`), and responsive layouts across desktop and mobile viewports.

---

## Screenshots (Desktop & Mobile Responsive)

All screenshots below were captured directly from the live running application (`http://localhost:5996`) at **Desktop (`1440×900`)** and **Mobile (`390×844`)** viewports.

### 1. Authentication & Live AQI Showcase (`/login`)
| Desktop (`1440×900`) | Mobile (`390×844`) |
| :---: | :---: |
| ![Login Desktop](docs/screenshots/login-desktop.png) | ![Login Mobile](docs/screenshots/login-mobile.png) |

### 2. Air Quality Monitor, 3D Smoke Toxicity & GIS Map (`/hotspot-detection`)
| Desktop (`1440×900`) | Mobile (`390×844`) |
| :---: | :---: |
| ![Hotspot Desktop](docs/screenshots/hotspot-desktop.png) | ![Hotspot Mobile](docs/screenshots/hotspot-mobile.png) |

### 3. ML Air Quality Intelligence & Groq AI Synthesis (`/intelligence`)
| Desktop (`1440×900`) | Mobile (`390×844`) |
| :---: | :---: |
| ![ML Intelligence Desktop](docs/screenshots/intelligence-desktop.png) | ![ML Intelligence Mobile](docs/screenshots/intelligence-mobile.png) |

### 4. Future Health Advisory & AQLI Projections (`/future-health-advisory`)
| Desktop (`1440×900`) | Mobile (`390×844`) |
| :---: | :---: |
| ![Health Advisory Desktop](docs/screenshots/advisory-desktop.png) | ![Health Advisory Mobile](docs/screenshots/advisory-mobile.png) |

### 5. Live Air Quality News & Video Guides (`/air-quality-news`)
| Desktop (`1440×900`) | Mobile (`390×844`) |
| :---: | :---: |
| ![News Desktop](docs/screenshots/news-desktop.png) | ![News Mobile](docs/screenshots/news-mobile.png) |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.9, Vite 7, Tailwind CSS v4, Framer Motion, Lucide React |
| **Mapping & Charts** | Leaflet, React Leaflet, `leaflet.heat`, Recharts |
| **ML & AI** | TensorFlow.js (`@tensorflow/tfjs`), Groq LLM API, University of Chicago AQLI Model |
| **Data & Auth** | OpenWeather Air Pollution API, Open-Meteo Air Quality API, WAQI/AQICN, Firebase Auth & Firestore |

---

## Project Structure

```text
PurePulse_web-master/
├── docs/
│   └── screenshots/          # Desktop (1440x900) & Mobile (390x844) captures
├── public/                   # Static icons & brand assets
├── src/
│   ├── components/
│   │   ├── AirQualityHotspotDetection.tsx  # GIS hotspots, 3D smoke toxicity & health avatar
│   │   ├── AirQualityMonitor.tsx           # Live pollutant breakdowns & gauges
│   │   ├── AirQualityNews.tsx              # RSS environmental news & video guides
│   │   ├── AppShell.tsx                    # Responsive sidebar, quick cities & OWM Key modal
│   │   ├── FutureHealthAdvisory.tsx        # AQLI projections, biology table & climate models
│   │   ├── HealthAvatar3D.tsx              # Condition-reactive 3D respiratory avatar
│   │   ├── LiveAQIMap.tsx                  # Multi-layer Leaflet map (Clean/Street/Satellite/Dark)
│   │   ├── RealTimeMLDashboard.tsx         # 6h/12h/24h ML forecasting & Groq AI synthesis
│   │   └── SmokeToxicityCard.tsx           # Berkeley Earth cigarette-equivalent simulator
│   ├── pages/
│   │   ├── AuthPage.tsx                    # Responsive Sign-In / Sign-Up & live showcase
│   │   ├── Dashboard.tsx                   # Authenticated home AQI & AI health dashboard
│   │   └── UserInfoForm.tsx                # Respiratory profile onboarding
│   ├── services/
│   │   ├── OpenWeatherService.ts           # OpenWeather Air Pollution API + Open-Meteo fallback
│   │   ├── GroqAIService.ts                # Groq LLM health & forecast synthesis
│   │   ├── LocationService.ts              # Geocoding, geolocation & synchronized city state
│   │   ├── MLForecastingEngine.ts          # Browser-side time-series forecasting
│   │   └── SpatialRiskMapper.ts            # Spatial interpolation & hotspot risk mapping
│   └── App.tsx                             # Route definitions & auth guards
├── start.sh                                # One-command launcher on port 5996
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+ and **npm**

### Environment Configuration

Create a `.env` file in the project root with your API credentials (do not commit `.env`):

```env
VITE_OPENWEATHER_API_KEY=your_openweathermap_api_key
VITE_GROQ_API_KEY=your_groq_api_key
VITE_AQICN_API_TOKEN=your_aqicn_api_token
```

> **Note:** OpenWeather API keys can also be entered or updated interactively inside the web UI via the **OWM Key** button in the header. When omitted, telemetry automatically uses Open-Meteo real-time feeds.

### Run Locally (Port `5996`)

```bash
chmod +x start.sh
./start.sh
```

Or run the Vite server manually:

```bash
npm install
npm run dev -- --port 5996 --host
```

Open [http://localhost:5996](http://localhost:5996) in your browser.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `./start.sh` | Installs dependencies if missing and starts the app on port `5996` |
| `npm run dev` | Starts Vite development server |
| `npm run build` | Type-checks with `tsc -b` and builds production bundle into `dist/` |
| `npm run lint` | Runs ESLint across all TypeScript and TSX files |
| `npm run preview` | Previews the production build locally |

---

## License

This project is licensed under the [MIT License](LICENSE).
