import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { CIRCUITS, DRIVERS, generateDriverTelemetry } from './data/circuits.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'f1-speed-analyser-api' });
});

app.get('/api/circuits', (_req, res) => {
  res.json({
    circuits: CIRCUITS.map(({ controlPoints, ...meta }) => meta),
    drivers: DRIVERS,
  });
});

app.get('/api/circuits/:id/telemetry', (req, res) => {
  const circuit = CIRCUITS.find((c) => c.id === req.params.id);
  if (!circuit) {
    return res.status(404).json({ error: `Circuit '${req.params.id}' not found` });
  }

  const primaryId = (req.query.driver || 'VER').toUpperCase();
  const compareId = (req.query.driver2 || 'LEC').toUpperCase();

  const primaryDriver = DRIVERS.find((d) => d.id === primaryId) || DRIVERS[0];
  const compareDriver = DRIVERS.find((d) => d.id === compareId) || DRIVERS[1];

  const primary = generateDriverTelemetry(circuit, primaryDriver);
  const comparison = generateDriverTelemetry(circuit, compareDriver);

  const allLaps = DRIVERS.map((d) => {
    const t = d.id === primaryDriver.id ? primary : d.id === compareDriver.id ? comparison : generateDriverTelemetry(circuit, d);
    return {
      id: d.id,
      name: d.name,
      team: d.team,
      color: d.color,
      lapTimeSec: t.lapTimeSec,
      lapTimeFormatted: t.lapTimeFormatted,
      maxSpeed: t.maxSpeed,
    };
  }).sort((a, b) => a.lapTimeSec - b.lapTimeSec);

  const fastestSec = allLaps[0]?.lapTimeSec || 0;
  const standings = allLaps.map((entry, idx) => ({
    ...entry,
    pos: idx + 1,
    gapSec: Number((entry.lapTimeSec - fastestSec).toFixed(3)),
  }));

  const deltaSeries = primary.samples.map((s, idx) => ({
    distanceM: s.distanceM,
    deltaSec: Number((s.timeSec - comparison.samples[idx].timeSec).toFixed(3)),
  }));

  res.json({
    circuit,
    primary,
    comparison,
    deltaSeries,
    standings,
  });
});

// Serve production build if available
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`F1 Speed Analyser API running on http://localhost:${PORT}`);
});
