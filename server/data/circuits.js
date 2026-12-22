/**
 * F1 Circuit definitions with 3D spatial control points (x, y, z)
 * and corner/sector metadata for realistic telemetry synthesis.
 */

export const DRIVERS = [
  { id: 'VER', name: 'Max Verstappen', team: 'Red Bull Racing', color: '#3671C6', paceFactor: 1.008, brakingSkill: 0.99 },
  { id: 'LEC', name: 'Charles Leclerc', team: 'Ferrari', color: '#E8002D', paceFactor: 1.004, brakingSkill: 0.98 },
  { id: 'NOR', name: 'Lando Norris', team: 'McLaren', color: '#FF8000', paceFactor: 1.005, brakingSkill: 0.97 },
  { id: 'HAM', name: 'Lewis Hamilton', team: 'Ferrari', color: '#FF3B5C', paceFactor: 1.001, brakingSkill: 0.985 },
  { id: 'PIA', name: 'Oscar Piastri', team: 'McLaren', color: '#FFB000', paceFactor: 1.002, brakingSkill: 0.975 },
];

export const CIRCUITS = [
  {
    id: 'monza',
    name: 'Autodromo Nazionale Monza',
    shortName: 'Monza',
    country: 'Italy',
    lengthKm: 5.793,
    corners: 11,
    lapRecord: '1:21.046',
    topSpeedKmh: 356,
    drsZones: [
      [0.02, 0.16],
      [0.52, 0.67],
    ],
    controlPoints: [
      [0, 0, 0],
      [18, 0, 0],
      [34, 0.2, 0.5],
      [36, 0.2, 4],
      [33, 0.1, 6],
      [28, 0.3, 14],
      [20, 0.5, 22],
      [12, 0.4, 21],
      [9, 0.3, 17],
      [4, 0.2, 20],
      [-6, 0.1, 24],
      [-18, 0, 22],
      [-28, -0.2, 16],
      [-32, -0.2, 8],
      [-25, 0, 2],
      [-14, 0, -1],
    ],
  },
  {
    id: 'silverstone',
    name: 'Silverstone Circuit',
    shortName: 'Silverstone',
    country: 'United Kingdom',
    lengthKm: 5.891,
    corners: 18,
    lapRecord: '1:27.097',
    topSpeedKmh: 332,
    drsZones: [
      [0.14, 0.27],
      [0.64, 0.78],
    ],
    controlPoints: [
      [0, 0, 0],
      [14, 0.2, -2],
      [24, 0.4, 4],
      [20, 0.3, 12],
      [14, 0.1, 10],
      [10, 0.1, 18],
      [22, 0.5, 24],
      [26, 0.6, 16],
      [18, 0.4, 6],
      [6, 0.2, 22],
      [-8, 0.1, 25],
      [-18, 0.3, 18],
      [-24, 0.5, 10],
      [-28, 0.4, 0],
      [-20, 0.2, -8],
      [-10, 0, -5],
    ],
  },
  {
    id: 'spa',
    name: 'Circuit de Spa-Francorchamps',
    shortName: 'Spa-Francorchamps',
    country: 'Belgium',
    lengthKm: 7.004,
    corners: 19,
    lapRecord: '1:44.701',
    topSpeedKmh: 344,
    drsZones: [
      [0.12, 0.28],
      [0.82, 0.96],
    ],
    controlPoints: [
      [0, 0, 0],
      [12, -0.5, 2],
      [16, 1.8, 8],
      [26, 3.6, 16],
      [34, 4.2, 22],
      [30, 3.8, 28],
      [20, 3.2, 25],
      [14, 2.4, 30],
      [2, 1.5, 26],
      [-10, 0.8, 22],
      [-22, 0.4, 26],
      [-30, 0.2, 18],
      [-26, 0.5, 8],
      [-18, 0.3, 2],
      [-10, 0.1, -4],
      [-4, 0, -2],
    ],
  },
  {
    id: 'suzuka',
    name: 'Suzuka International Racing Course',
    shortName: 'Suzuka',
    country: 'Japan',
    lengthKm: 5.807,
    corners: 18,
    lapRecord: '1:30.983',
    topSpeedKmh: 328,
    drsZones: [
      [0.88, 0.99],
    ],
    controlPoints: [
      [0, 0, 0],
      [16, -0.2, 0],
      [26, 0.1, 6],
      [22, 0.4, 12],
      [16, 0.6, 10],
      [12, 0.8, 16],
      [6, 1.1, 14],
      [0, 1.4, 22],
      [-12, 1.8, 26],
      [-24, 1.2, 20],
      [-28, 0.6, 10],
      [-18, 0.2, 4],
      [-8, 1.2, -2],
      [-18, 0.8, -10],
      [-24, 0.4, -4],
      [-12, 0.1, -2],
    ],
  },
];

/**
 * Catmull-Rom spline interpolation for smooth 3D track sampling.
 */
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    0.5 * ((2 * p1[2]) + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3),
  ];
}

function sampleClosedSpline(controlPoints, numSamples) {
  const n = controlPoints.length;
  const pts = [];
  for (let i = 0; i < numSamples; i++) {
    const u = (i / numSamples) * n;
    const seg = Math.floor(u) % n;
    const t = u - Math.floor(u);
    const p0 = controlPoints[(seg - 1 + n) % n];
    const p1 = controlPoints[seg];
    const p2 = controlPoints[(seg + 1) % n];
    const p3 = controlPoints[(seg + 2) % n];
    pts.push(catmullRom(p0, p1, p2, p3, t));
  }
  return pts;
}

function computeGear(speedKmh) {
  if (speedKmh < 85) return 2;
  if (speedKmh < 125) return 3;
  if (speedKmh < 165) return 4;
  if (speedKmh < 210) return 5;
  if (speedKmh < 255) return 6;
  if (speedKmh < 295) return 7;
  return 8;
}

function computeRpm(speedKmh, gear) {
  const gearBands = {
    2: [50, 95],
    3: [85, 135],
    4: [120, 175],
    5: [160, 220],
    6: [205, 265],
    7: [250, 305],
    8: [290, 360],
  };
  const [low, high] = gearBands[gear] || [60, 350];
  const ratio = Math.min(1, Math.max(0, (speedKmh - low) / (high - low)));
  return Math.round(9200 + ratio * 3300);
}

/**
 * Generates physics-inspired lap telemetry for a given circuit and driver.
 */
export function generateDriverTelemetry(circuit, driver, numSamples = 240) {
  const pts = sampleClosedSpline(circuit.controlPoints, numSamples);
  const curvatures = new Array(numSamples).fill(0);

  for (let i = 0; i < numSamples; i++) {
    const prev = pts[(i - 2 + numSamples) % numSamples];
    const curr = pts[i];
    const next = pts[(i + 2) % numSamples];
    const v1 = [curr[0] - prev[0], curr[2] - prev[2]];
    const v2 = [next[0] - curr[0], next[2] - curr[2]];
    const len1 = Math.hypot(v1[0], v1[1]) || 1;
    const len2 = Math.hypot(v2[0], v2[1]) || 1;
    const dot = Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (len1 * len2)));
    const angle = Math.acos(dot);
    curvatures[i] = angle / ((len1 + len2) * 0.5);
  }

  // Smooth curvature & lookahead for braking zones
  const targetSpeeds = new Array(numSamples).fill(circuit.topSpeedKmh);
  for (let i = 0; i < numSamples; i++) {
    const k = curvatures[i];
    const cornerSpeed = Math.max(68, Math.min(circuit.topSpeedKmh, 345 / (1 + k * 7.2)));
    targetSpeeds[i] = cornerSpeed * driver.paceFactor;
  }

  // Backward pass: braking deceleration limit
  for (let pass = 0; pass < 3; pass++) {
    for (let i = numSamples - 1; i >= 0; i--) {
      const nextIdx = (i + 1) % numSamples;
      const maxApproach = targetSpeeds[nextIdx] + 15 * driver.brakingSkill;
      if (targetSpeeds[i] > maxApproach) {
        targetSpeeds[i] = maxApproach;
      }
    }
    // Forward pass: acceleration limit
    for (let i = 0; i < numSamples; i++) {
      const prevIdx = (i - 1 + numSamples) % numSamples;
      const maxExit = targetSpeeds[prevIdx] + 11.5 * driver.paceFactor;
      if (targetSpeeds[i] > maxExit) {
        targetSpeeds[i] = maxExit;
      }
    }
  }

  const samples = [];
  let elapsedSec = 0;
  const segmentKm = circuit.lengthKm / numSamples;
  const sectorTimes = [0, 0, 0];

  for (let i = 0; i < numSamples; i++) {
    const progress = i / numSamples;
    const speedKmh = Math.round(targetSpeeds[i]);
    const prevSpeed = targetSpeeds[(i - 1 + numSamples) % numSamples];
    const nextSpeed = targetSpeeds[(i + 1) % numSamples];
    const deltaV = nextSpeed - prevSpeed;

    const drs = circuit.drsZones.some(([s, e]) => progress >= s && progress <= e) && speedKmh > 255;
    const finalSpeed = drs ? Math.min(circuit.topSpeedKmh, speedKmh + 10) : speedKmh;

    let throttle = 100;
    let brake = 0;
    if (deltaV < -3.5) {
      throttle = 0;
      brake = Math.min(100, Math.round(Math.abs(deltaV) * 6.5));
    } else if (deltaV < -0.5) {
      throttle = Math.max(15, Math.round(55 + deltaV * 12));
      brake = Math.min(40, Math.round(Math.abs(deltaV) * 5));
    } else if (finalSpeed < 160 && deltaV < 2.5) {
      throttle = Math.round(62 + (finalSpeed / 160) * 28);
    }

    const gear = computeGear(finalSpeed);
    const rpm = computeRpm(finalSpeed, gear);
    const latG = Number(Math.min(5.2, curvatures[i] * (finalSpeed / 100) * 3.8).toFixed(2));
    const dt = (segmentKm / Math.max(40, finalSpeed)) * 3600;
    elapsedSec += dt;

    const sectorIdx = progress < 0.333 ? 0 : progress < 0.666 ? 1 : 2;
    sectorTimes[sectorIdx] += dt;

    samples.push({
      index: i,
      progress: Number(progress.toFixed(4)),
      distanceM: Math.round(progress * circuit.lengthKm * 1000),
      point: pts[i],
      speed: finalSpeed,
      throttle,
      brake,
      gear,
      rpm,
      drs,
      latG,
      timeSec: Number(elapsedSec.toFixed(3)),
    });
  }

  const formatLap = (sec) => {
    const mins = Math.floor(sec / 60);
    const rem = (sec % 60).toFixed(3).padStart(6, '0');
    return `${mins}:${rem}`;
  };

  return {
    driver,
    lapTimeSec: Number(elapsedSec.toFixed(3)),
    lapTimeFormatted: formatLap(elapsedSec),
    sectors: sectorTimes.map((s) => Number(s.toFixed(3))),
    maxSpeed: Math.max(...samples.map((s) => s.speed)),
    avgSpeed: Math.round(samples.reduce((acc, s) => acc + s.speed, 0) / samples.length),
    samples,
  };
}
