import express from 'express';
import cors from 'cors';
import { CIRCUITS, DRIVERS, TYRE_COMPOUNDS, PIT_STRATEGIES, generateDriverTelemetry } from './data/circuits.js';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'pitwall-3d-api' });
  });

  app.get('/api/circuits', (_req, res) => {
    res.json({
      circuits: CIRCUITS.map(({ controlPoints, ...meta }) => meta),
      drivers: DRIVERS,
      compounds: Object.values(TYRE_COMPOUNDS),
      strategies: PIT_STRATEGIES,
    });
  });

  app.get('/api/circuits/:id/telemetry', (req, res) => {
    const circuit = CIRCUITS.find((c) => c.id === req.params.id);
    if (!circuit) {
      return res.status(404).json({ error: `Circuit '${req.params.id}' not found` });
    }

    const primaryId = (req.query.driver || 'VER').toUpperCase();
    const compoundId = (req.query.compound || 'SOFT').toUpperCase();
    const rawDrivers = req.query.drivers
      ? req.query.drivers.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
      : [primaryId, (req.query.driver2 || 'LEC').toUpperCase()];

    const uniqueIds = [...new Set([primaryId, ...rawDrivers])];
    const primaryDriver = DRIVERS.find((d) => d.id === primaryId) || DRIVERS[0];
    const compareDrivers = uniqueIds
      .filter((id) => id !== primaryDriver.id)
      .map((id) => DRIVERS.find((d) => d.id === id))
      .filter(Boolean);

    if (compareDrivers.length === 0) {
      compareDrivers.push(DRIVERS.find((d) => d.id !== primaryDriver.id) || DRIVERS[1]);
    }

    const telemetryById = {};
    DRIVERS.forEach((d) => {
      const cId = d.id === primaryDriver.id ? compoundId : 'MEDIUM';
      telemetryById[d.id] = generateDriverTelemetry(circuit, d, 240, cId);
    });

    const primary = telemetryById[primaryDriver.id];
    const comparisons = compareDrivers.map((d) => telemetryById[d.id]);
    const comparison = comparisons[0];

    const allLaps = DRIVERS.map((d) => {
      const t = telemetryById[d.id];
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
      comparisons,
      deltaSeries,
      standings,
    });
  });

  return app;
}
