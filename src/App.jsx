import React, { useEffect, useState } from 'react';
import TrackScene3D from './components/TrackScene3D.jsx';
import TelemetryCharts from './components/TelemetryCharts.jsx';

export default function App() {
  const [circuits, setCircuits] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [selectedCircuit, setSelectedCircuit] = useState('monza');
  const [driver1, setDriver1] = useState('VER');
  const [driver2, setDriver2] = useState('LEC');
  const [telemetry, setTelemetry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sampleIndex, setSampleIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [colorMode, setColorMode] = useState('speed');
  const [cameraPreset, setCameraPreset] = useState('overview');
  const [trackView, setTrackView] = useState(false);

  useEffect(() => {
    fetch('/api/circuits')
      .then((res) => res.json())
      .then((data) => {
        setCircuits(data.circuits || []);
        setDrivers(data.drivers || []);
      })
      .catch(() => setError('Failed to connect to Express telemetry API.'));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    fetch(`/api/circuits/${selectedCircuit}/telemetry?driver=${driver1}&driver2=${driver2}`)
      .then((res) => {
        if (!res.ok) throw new Error('Telemetry fetch failed');
        return res.json();
      })
      .then((data) => {
        setTelemetry(data);
        setSampleIndex(0);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [selectedCircuit, driver1, driver2]);

  useEffect(() => {
    if (!playing || !telemetry?.primary?.samples?.length) return;
    const total = telemetry.primary.samples.length;
    const intervalMs = Math.max(16, Math.round(45 / playbackSpeed));
    const timer = setInterval(() => {
      setSampleIndex((prev) => (prev + 1) % total);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [playing, playbackSpeed, telemetry]);

  const primary = telemetry?.primary;
  const comparison = telemetry?.comparison;
  const currentSample = primary?.samples?.[sampleIndex];
  const currentDelta = telemetry?.deltaSeries?.[sampleIndex]?.deltaSec ?? 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-badge">F1 TELEMETRY</span>
          <div>
            <h1>F1 Speed Analyser</h1>
            <p>Interactive 3D spatial circuit telemetry &amp; driver pace comparison</p>
          </div>
        </div>

        <div className="controls-bar">
          <div className="control-group">
            <label>Circuit</label>
            <select value={selectedCircuit} onChange={(e) => setSelectedCircuit(e.target.value)}>
              {circuits.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName} ({c.country})
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>Primary Driver</label>
            <select value={driver1} onChange={(e) => setDriver1(e.target.value)}>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id} — {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>Compare Driver</label>
            <select value={driver2} onChange={(e) => setDriver2(e.target.value)}>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id} — {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>3D Heatmap</label>
            <select value={colorMode} onChange={(e) => setColorMode(e.target.value)}>
              <option value="speed">Speed (km/h)</option>
              <option value="inputs">Throttle / Brake</option>
            </select>
          </div>
        </div>
      </header>

      {error && (
        <div className="panel" style={{ borderColor: '#ff2a2a', color: '#ff8a8a' }}>
          {error}
        </div>
      )}

      {/* Live Telemetry KPI Strip */}
      <section className="kpi-strip">
        <div className="kpi-card">
          <div className="kpi-label">Speed</div>
          <div className="kpi-value">{currentSample ? `${currentSample.speed} km/h` : '--'}</div>
          <div className="kpi-sub">Max: {primary?.maxSpeed ?? '--'} km/h</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Gear / RPM</div>
          <div className="kpi-value">
            {currentSample ? `G${currentSample.gear}` : '--'}{' '}
            <span style={{ fontSize: '0.85rem', color: '#8b9bb4' }}>
              {currentSample ? `${currentSample.rpm.toLocaleString()}` : ''}
            </span>
          </div>
          <div className="kpi-sub">Lat G: {currentSample?.latG ?? '--'} G</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Throttle / Brake</div>
          <div className="kpi-value">
            <span style={{ color: '#00e676' }}>{currentSample?.throttle ?? 0}%</span> /{' '}
            <span style={{ color: '#ff2a2a' }}>{currentSample?.brake ?? 0}%</span>
          </div>
          <div className="kpi-sub">
            DRS:{' '}
            <span className={`drs-pill ${currentSample?.drs ? 'drs-on' : 'drs-off'}`}>
              {currentSample?.drs ? 'OPEN' : 'CLOSED'}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Lap Time ({primary?.driver?.id || '--'})</div>
          <div className="kpi-value">{primary?.lapTimeFormatted ?? '--'}</div>
          <div className="kpi-sub">Avg: {primary?.avgSpeed ?? '--'} km/h</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Delta vs {comparison?.driver?.id || '--'}</div>
          <div
            className="kpi-value"
            style={{ color: currentDelta <= 0 ? '#00e676' : '#ff2a2a' }}
          >
            {currentDelta > 0 ? `+${currentDelta.toFixed(3)}s` : `${currentDelta.toFixed(3)}s`}
          </div>
          <div className="kpi-sub">
            Dist: {currentSample ? `${currentSample.distanceM} m` : '--'}
          </div>
        </div>
      </section>

      {/* Main 3D Viewport + Synchronized Telemetry Charts */}
      <main className="main-grid">
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">
              3D Spatial Circuit — {telemetry?.circuit?.name || 'Loading...'}
            </span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={trackView}
                  onChange={(e) => setTrackView(e.target.checked)}
                />
                <span className="toggle-slider" />
                <span className="toggle-label">Track View</span>
              </label>
              <button
                className={cameraPreset === 'overview' ? 'active' : ''}
                onClick={() => setCameraPreset('overview')}
              >
                Overview
              </button>
              <button
                className={cameraPreset === 'top' ? 'active' : ''}
                onClick={() => setCameraPreset('top')}
              >
                Top-Down
              </button>
              <button
                className={cameraPreset === 'chase' ? 'active' : ''}
                onClick={() => setCameraPreset('chase')}
              >
                Chase Cam
              </button>
            </div>
          </div>

          {loading ? (
            <div className="canvas-wrap" style={{ display: 'grid', placeItems: 'center', color: '#8b9bb4' }}>
              Loading 3D circuit &amp; telemetry...
            </div>
          ) : (
            <TrackScene3D
              primary={primary}
              comparison={comparison}
              sampleIndex={sampleIndex}
              colorMode={colorMode}
              cameraPreset={cameraPreset}
              trackView={trackView}
            />
          )}

          <div className="legend-bar">
            <div>
              {colorMode === 'speed' ? (
                <>
                  <span>70 km/h</span>
                  <span className="heatmap-gradient" />
                  <span>355 km/h</span>
                </>
              ) : (
                <>
                  <span style={{ color: '#00e676' }}>● Full Throttle</span>{' · '}
                  <span style={{ color: '#ffb800' }}>● Partial / Coast</span>{' · '}
                  <span style={{ color: '#ff2a2a' }}>● Braking</span>
                </>
              )}
            </div>
            <div>Drag to orbit · Scroll to zoom</div>
          </div>

          <div className="playback-bar">
            <button className="primary" onClick={() => setPlaying((p) => !p)}>
              {playing ? 'Pause' : 'Play'}
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(0, (primary?.samples?.length || 1) - 1)}
              value={sampleIndex}
              onChange={(e) => {
                setPlaying(false);
                setSampleIndex(Number(e.target.value));
              }}
            />
            <select
              value={playbackSpeed}
              onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
              aria-label="Playback speed"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
            </select>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Telemetry Traces &amp; Sector Splits</span>
            <span style={{ fontSize: '0.78rem', color: '#8b9bb4' }}>
              Click any chart to scrub lap
            </span>
          </div>

          <TelemetryCharts
            primary={primary}
            comparison={comparison}
            sampleIndex={sampleIndex}
            onScrub={(idx) => {
              setPlaying(false);
              setSampleIndex(idx);
            }}
          />

          {primary?.sectors && (
            <div className="sector-row">
              {primary.sectors.map((sec, idx) => (
                <div key={idx} className="sector-pill">
                  <div style={{ fontSize: '0.68rem', color: '#8b9bb4' }}>SECTOR {idx + 1}</div>
                  <div>{sec.toFixed(3)}s</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
