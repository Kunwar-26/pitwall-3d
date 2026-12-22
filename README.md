# F1 Speed Analyser

Interactive Formula 1 telemetry and speed visualization web app with **3D spatial rendering**, built with **React**, **Three.js**, and **Express**.

## Features

- **3D Spatial Circuit Renderer (Three.js):** Interactive 3D track spline with elevation, vertex-colored speed heatmap (or throttle/brake zones), start/finish marker, OrbitControls, and camera presets (`Overview`, `Top-Down`, `Chase Cam`).
- **Real-Time Lap Playback & Comparison:** Compare two drivers (`VER`, `LEC`, `NOR`, `HAM`, `PIA`) across iconic F1 circuits (`Monza`, `Silverstone`, `Spa-Francorchamps`, `Suzuka`) with live delta timing.
- **Synchronized Telemetry Traces:** Interactive SVG charts for Speed (km/h), Throttle & Brake (%), Gear & Lateral G-force — click any chart or scrub the timeline to inspect any point on the 3D circuit.
- **Express REST API:** Serves circuit metadata and physics-inspired lap telemetry via `/api/circuits` and `/api/circuits/:id/telemetry`.

## Tech Stack

- **Frontend:** React 19, Vite, Three.js
- **Backend:** Express.js, Node.js

## Getting Started

```bash
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001`

### Production Build

```bash
npm run build
npm start
```
