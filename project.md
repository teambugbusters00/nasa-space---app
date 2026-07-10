# Exoplanet Detection Mission Control AI Platform

Welcome to the **NASA KOI AI Mission Control Platform**, a state-of-the-art interactive dashboard designed for exploring, simulating, and detecting exoplanetary transit candidates from the Kepler Space Telescope.

This repository integrates an advanced deep learning framework (PyTorch backend) with a highly futuristic, real-time interactive user interface built with React, Styled Elements, Framer Motion, and Recharts.

---

## 🌌 Project Architecture

The application is structured into two main components:
1. **Frontend**: A single-page, real-time React application styled as an advanced space agency mission control room (dark-sky theme, glowing holographic widgets, live graphs, and interactive 3D solar system orrery).
2. **Backend**: A robust FastAPI microservice that loads PyTorch deep learning models to predict exoplanet probabilities from Kepler Interest Candidates (KOIs). It supports batch CSV analysis, WebSocket streaming feeds, health monitoring, and system metrics.

```
                  ┌─────────────────────────────────────────┐
                  │          React Frontend Client          │
                  │   (Orrery, Chat, Stats, Plots, Websock)  │
                  └──────┬───────────────────────────▲──────┘
                         │                           │
              POST /predict_csv (Form Upload)       WS /ws (Streams)
              GET  /api/stats                       GET  /api/health
                         │                           │
                  ┌──────▼───────────────────────────┴──────┐
                  │             FastAPI Backend             │
                  │        (api_predict.py Webserver)       │
                  └──────────────────┬──────────────────────┘
                                     │
                        Loads Torch weights & features
                                     │
                  ┌──────▼───────────────────────────┐
                  │        Residual MLP v2 Model    │
                  │        (models.py & PyTorch)     │
                  └──────────────────────────────────┘
```

---

## ⚙️ Backend Architecture (Python & FastAPI)

The backend provides low-latency inference endpoints, health checks, and stats, utilizing PyTorch models trained on Kepler data.

### 1. Key Source Files
*   **[api_predict.py](file:///c:/Users/vijayjoping/vs%20code/nasa%20space%20app/Exoplanet-Detection-U-using-ai-and-ml/api_predict.py)**: The main web application server. Orchestrates routes, processes CSV data stream into structured tabular matrices, hosts a real-time WebSocket `/ws` connection, serves the React static build directory, and returns system health/statistics.
*   **[models.py](file:///c:/Users/vijayjoping/vs%20code/nasa%20space%20app/Exoplanet-Detection-U-using-ai-and-ml/models.py)**: Defines the Neural Network architecture. Features **Residual MLP v2** blocks, 1D Squeeze-and-Excitation TimeCNN, Layer Normalization, and GELU activations.
*   **[preprocess.py](file:///c:/Users/vijayjoping/vs%20code/nasa%20space%20app/Exoplanet-Detection-U-using-ai-and-ml/preprocess.py)**: Feature extraction pipeline transforming raw candidate variables (periods, transits, stellar ages) using log-transforms (`log1p`) and physical ratios.

### 2. Feature Engineering & Deep Learning Model
*   **18 High-Performance Features**: Log-transformed metrics for skewed values (orbit periods, transit depths, planetary radius) and physical stellar ratios (planetary-to-stellar radius, thermal equilibrium ratios, stellar surface gravity, and transit duty cycles).
*   **Robust Confidence Metrics**: Uses soft-margin probabilities and custom Gaussian jitter algorithms during demo modes to generate realistic confidence profiles.

---

## 🎨 Frontend Architecture (React)

The frontend features a pixel-perfect, premium dark space dashboard with a glowing HUD interface, custom animation loops, and interactive panels.

### 1. Key Source Files
*   **[src/App.js](file:///c:/Users/vijayjoping/vs%20code/nasa%20space%20app/Exoplanet-Detection-U-using-ai-and-ml/src/App.js)**: The consolidated all-in-one hub. Manages global states, processes user actions, displays real-time socket connections, and hosts UI panels.
*   **[src/index.js](file:///c:/Users/vijayjoping/vs%20code/nasa%20space%20app/Exoplanet-Detection-U-using-ai-and-ml/src/index.js)**: Initializes the root renderer, applies global dark theme resets, and configures smooth anchor scrolling.

### 2. HUD Dashboard Components
*   **3D Orrery & Star Field**: Responsive HTML5 multi-layered spiral galaxy canvas backdrop accompanied by animated orbiting planet nodes representing candidate systems (Kepler-10b, Kepler-22b, Kepler-452b, Kepler-186f, TOI-700d). Features click-to-select parameters, auto-rotate, and custom hover states.
*   **AI Model Core Circle Gauge**: Custom SVG circular progress ring visualizing the $91\%$ ROC-AUC score alongside network properties.
*   **NOVA AI Assistant**: Chat-bot window complete with animated floating robot avatar, glowing purple visor, blink intervals, quick command suggestions, and query response simulations.
*   **WebSocket Stream Visualizer**: Real-time Area Chart rendering live input packet data feeds, latency response rates, and streaming packet counts.
*   **Analysis Results**: Distribution wave charts showing High, Medium, and Low planet likelihoods mapped across Kepler candidate IDs.

---

## 🚀 Running the Project

### Prerequisites
*   Python 3.10+
*   Node.js 16+

### 1. Start Backend Server
```powershell
# Create & activate virtual environment
python -m venv .venv
.venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt

# Launch FastAPI webserver (port 8000)
python api_predict.py
```

### 2. Serve / Build Frontend
```bash
# Install NPM dependencies
npm install

# Run hot-reloading development server
npm start

# Compile production-ready static assets
npm run build
```

---

## 📊 API Endpoint Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/predict_csv` | Processes uploaded CSV data sheets containing candidate Kepler features, generating individual probabilities. |
| `WS` | `/ws` | Handles active full-duplex socket streams. Receives candidates and broadcasts predictions. |
| `GET` | `/api/health` | Returns server health status, uptime, current timestamps, and engine mode (`ai` or `demo`). |
| `GET` | `/api/stats` | Delivers exoplanet statistics including confirmed counts, candidates analyzed, and model metadata. |
