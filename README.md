# F1 Speed Analyser

**Live Demo:** [https://f1-speed-analyser.vercel.app](https://f1-speed-analyser.vercel.app)

Interactive Formula 1 telemetry and speed visualization web app with **3D spatial rendering**, built with **React**, **Three.js**, and **Express**.

## Features

- **3D Spatial Circuit Renderer (Three.js):** Interactive 3D track spline with elevation, speed/input heatmaps, **Track View** (tarmac, white track-limit lines, red-and-white kerbs, starting grid, pit wall, floodlight towers, and grandstands), detailed 3D F1 car models, `OrbitControls`, and `Overview` / `Top` / `Chase` camera presets.
- **Multi-Driver Grid Comparison:** Compare 2 to 5 drivers (`VER`, `LEC`, `NOR`, `HAM`, `PIA`) simultaneously on the 3D circuit and in the **Speed (km/h)** trace via the interactive **Timing Tower**.
- **Garage Telemetry & Dual Themes:** Synchronized **Speed**, **Live Delta (`Δs`)**, and **Throttle & Brake** traces with hover crosshairs, a **G-Force Friction Circle**, Sector 1–3 splits, and **Night Race / Daylight Sheet** theme switching.
- **Express REST API (Vercel Serverless Ready):** Serves circuit metadata, standings, and physics-inspired lap telemetry via `/api/circuits` and `/api/circuits/:id/telemetry`.

## Tech Stack

- **Frontend:** React 19, Vite, Three.js
- **Backend:** Express.js, Node.js (deployed via Vercel Serverless Functions)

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
