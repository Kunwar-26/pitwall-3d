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
  const [trackView, setTrackView] = useState(true);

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

  // RPM shift-light bar (12 LEDs: 9000 -> 12500 RPM)
  const rpmRatio = currentSample ? Math.max(0, Math.min(1, (currentSample.rpm - 9000) / 3500)) : 0;
  const activeLeds = Math.round(rpmRatio * 12);

  return (
    <div className="pitwall-shell">
      <header className="broadcast-bar">
        <div className="brand-lockup">
          <div className="f1-slash">
            <span className="f1-slash-mark" />
            <span>F1 // SPEED ANALYSER</span>
          </div>
          <div className="session-tag">
            <span className="session-dot" />
            Pit-Wall Telemetry
          </div>
        </div>

        <div className="toolbar-controls">
          <div className="inline-select">
            <span>Circuit</span>
            <select aria-label="Circuit" value={selectedCircuit} onChange={(e) => setSelectedCircuit(e.target.value)}>
              {circuits.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName} ({c.country})
                </option>
              ))}
            </select>
          </div>

          <div className="inline-select">
            <span>Primary</span>
            <select aria-label="Primary driver" value={driver1} onChange={(e) => setDriver1(e.target.value)}>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id} · {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-select">
            <span>Compare</span>
            <select aria-label="Compare driver" value={driver2} onChange={(e) => setDriver2(e.target.value)}>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id} · {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-select">
            <span>Heatmap</span>
            <select aria-label="Heatmap mode" value={colorMode} onChange={(e) => setColorMode(e.target.value)}>
              <option value="speed">Speed</option>
              <option value="inputs">Throttle / Brake</option>
            </select>
          </div>
        </div>
      </header>

      {error && (
        <div style={{ padding: '10px 16px', background: '#260b0b', color: '#ff8a8a', borderBottom: '1px solid #5c1919' }}>
          {error}
        </div>
      )}

      <main className="pitwall-grid">
        {/* Left: 3D Spatial Circuit Stage */}
        <section className="stage-pane">
          <div className="stage-hud-top">
            <div className="circuit-chip">
              <h2>{telemetry?.circuit?.name || 'Loading Circuit...'}</h2>
              <div className="circuit-meta">
                {telemetry?.circuit
                  ? `${telemetry.circuit.lengthKm} KM · ${telemetry.circuit.corners} CORNERS · REC ${telemetry.circuit.lapRecord}`
                  : 'Fetching track geometry...'}
              </div>
            </div>

            <div className="hud-actions">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={trackView}
                  onChange={(e) => setTrackView(e.target.checked)}
                />
                <span className="toggle-slider" />
                <span className="toggle-label">Track View</span>
              </label>

              <div className="seg-group">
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
                  Top
                </button>
                <button
                  className={cameraPreset === 'chase' ? 'active' : ''}
                  onClick={() => setCameraPreset('chase')}
                >
                  Chase
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="canvas-wrap" style={{ display: 'grid', placeItems: 'center', color: '#7f8796', fontFamily: 'var(--font-mono)' }}>
              LOADING 3D TELEMETRY...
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

          <div className="stage-hud-bottom">
            <div className="legend-strip">
              <div>
                {colorMode === 'speed' ? (
                  <>
                    <span>70 km/h</span>
                    <span className="heatmap-bar" />
                    <span>355 km/h</span>
                  </>
                ) : (
                  <>
                    <span style={{ color: '#00e676' }}>Full Throttle</span>
                    {' · '}
                    <span style={{ color: '#ffb800' }}>Coast</span>
                    {' · '}
                    <span style={{ color: '#ff2a2a' }}>Braking</span>
                  </>
                )}
              </div>
              <div>
                Distance: {currentSample ? `${currentSample.distanceM} m` : '--'}
              </div>
            </div>

            <div className="scrubber-row">
              <button className="play-btn" onClick={() => setPlaying((p) => !p)}>
                {playing ? 'Pause' : 'Play'}
              </button>
              <input
                type="range"
                aria-label="Lap progress"
                min={0}
                max={Math.max(0, (primary?.samples?.length || 1) - 1)}
                value={sampleIndex}
                onChange={(e) => {
                  setPlaying(false);
                  setSampleIndex(Number(e.target.value));
                }}
              />
              <select
                className="speed-select"
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                aria-label="Playback speed"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1x</option>
                <option value={2}>2x</option>
              </select>
            </div>
          </div>
        </section>

        {/* Right: Pit-Wall Timing & Telemetry Traces */}
        <aside className="telemetry-pane">
          <div className="timing-tower">
            <div className="driver-slot">
              <div className="driver-code-row">
                <span className="team-pip" style={{ background: primary?.driver?.color || '#3671C6' }} />
                <span>{primary?.driver?.id || '--'}</span>
              </div>
              <div className="driver-lap">{primary?.lapTimeFormatted ?? '--'}</div>
              <div className="driver-sub">MAX {primary?.maxSpeed ?? '--'} KM/H</div>
            </div>

            <div className="driver-slot">
              <div className="driver-code-row">
                <span className="team-pip" style={{ background: comparison?.driver?.color || '#E8002D' }} />
                <span>{comparison?.driver?.id || '--'}</span>
              </div>
              <div className="driver-lap">{comparison?.lapTimeFormatted ?? '--'}</div>
              <div className="driver-sub">AVG {comparison?.avgSpeed ?? '--'} KM/H</div>
            </div>

            <div className="delta-box">
              <span className="delta-label">Live Delta</span>
              <span
                className="delta-val"
                style={{ color: currentDelta <= 0 ? 'var(--emerald)' : 'var(--f1-red)' }}
              >
                {currentDelta > 0 ? `+${currentDelta.toFixed(3)}s` : `${currentDelta.toFixed(3)}s`}
              </span>
            </div>
          </div>

          {/* Cockpit Telemetry Cluster */}
          <div className="cockpit-cluster">
            <div>
              <div className="speed-readout">
                <span className="speed-num">{currentSample ? currentSample.speed : '--'}</span>
                <span className="speed-unit">KM/H</span>
              </div>
              <div className="rpm-leds" aria-label="RPM shift lights">
                {Array.from({ length: 12 }).map((_, i) => {
                  const lit = i < activeLeds;
                  const ledColor = i < 4 ? '#00e676' : i < 8 ? '#e10600' : '#3b82f6';
                  return (
                    <span
                      key={i}
                      className="rpm-led"
                      style={{ background: lit ? ledColor : '#1d2028' }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="gear-cluster">
              <div className="gear-box">{currentSample ? currentSample.gear : '-'}</div>
              <div className="gear-meta">
                <strong>{currentSample ? `${currentSample.rpm.toLocaleString()} RPM` : '--'}</strong>
                <span>{currentSample ? `${currentSample.latG} G LAT` : '--'}</span>
                <div>
                  <span className={`drs-lamp ${currentSample?.drs ? 'open' : 'closed'}`}>
                    DRS {currentSample?.drs ? 'OPEN' : 'OFF'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pedal-bars">
              <div className="pedal-col">
                <div className="pedal-track">
                  <div
                    className="pedal-fill"
                    style={{ height: `${currentSample?.throttle ?? 0}%`, background: '#00e676' }}
                  />
                </div>
                <span>THR</span>
              </div>
              <div className="pedal-col">
                <div className="pedal-track">
                  <div
                    className="pedal-fill"
                    style={{ height: `${currentSample?.brake ?? 0}%`, background: '#ff2a2a' }}
                  />
                </div>
                <span>BRK</span>
              </div>
            </div>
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
            <div className="sector-grid">
              {primary.sectors.map((sec, idx) => {
                const cmpSec = comparison?.sectors?.[idx] ?? sec;
                const faster = sec <= cmpSec;
                return (
                  <div key={idx} className="sector-cell">
                    <div className="sector-cell-label">Sector {idx + 1}</div>
                    <div className="sector-cell-time">{sec.toFixed(3)}s</div>
                    <div
                      className="sector-bar"
                      style={{ background: faster ? '#00e676' : '#ffb800' }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
