import React, { useEffect, useState } from 'react';
import TrackScene3D from './components/TrackScene3D.jsx';
import TelemetryCharts, { GForceCircle } from './components/TelemetryCharts.jsx';

export default function App() {
  const [circuits, setCircuits] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [selectedCircuit, setSelectedCircuit] = useState('monza');
  const [driver1, setDriver1] = useState('VER');
  const [compareDrivers, setCompareDrivers] = useState(['LEC', 'NOR']);
  const [compound, setCompound] = useState('SOFT');
  const [compounds, setCompounds] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState('1-stop-sm');
  const [telemetry, setTelemetry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sampleIndex, setSampleIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [colorMode, setColorMode] = useState('speed');
  const [cameraPreset, setCameraPreset] = useState('overview');
  const [trackView, setTrackView] = useState(true);
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    fetch('/api/circuits')
      .then((res) => res.json())
      .then((data) => {
        setCircuits(data.circuits || []);
        setDrivers(data.drivers || []);
        setCompounds(data.compounds || []);
        setStrategies(data.strategies || []);
      })
      .catch(() => setError('Failed to connect to Express telemetry API.'));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    const allDrivers = [driver1, ...compareDrivers.filter((d) => d !== driver1)].join(',');
    fetch(`/api/circuits/${selectedCircuit}/telemetry?driver=${driver1}&drivers=${encodeURIComponent(allDrivers)}&compound=${compound}`)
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
  }, [selectedCircuit, driver1, compareDrivers, compound]);

  const primary = telemetry?.primary;
  const comparison = telemetry?.comparison;
  const comparisons = telemetry?.comparisons || [];
  const currentSample = primary?.samples?.[sampleIndex];
  const standings = telemetry?.standings || [];

  const toggleCompareDriver = (id) => {
    if (id === driver1) return;
    setCompareDrivers((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((d) => d !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const rpmRatio = currentSample ? Math.max(0, Math.min(1, (currentSample.rpm - 9000) / 3500)) : 0;
  const activeLeds = Math.round(rpmRatio * 12);

  return (
    <div className="pitwall-shell" data-theme={theme}>
      <header className="broadcast-bar">
        <div className="brand-lockup">
          <div className="f1-slash">
            <span className="f1-slash-mark" />
            <span>PITWALL 3D</span>
          </div>
          <div className="session-tag">
            <span className="session-dot" />
            Broadcast &amp; Garage Telemetry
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
            <select
              aria-label="Compare driver"
              value={compareDrivers[0] || 'LEC'}
              onChange={(e) => {
                const chosen = e.target.value;
                setCompareDrivers((prev) => [chosen, ...prev.filter((d) => d !== chosen && d !== driver1)]);
              }}
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id} · {d.name} ({compareDrivers.length} active)
                </option>
              ))}
            </select>
          </div>

          <div className="inline-select">
            <span>Tyre</span>
            <select aria-label="Tyre compound" value={compound} onChange={(e) => setCompound(e.target.value)}>
              {(compounds.length ? compounds : [{ id: 'SOFT', label: 'Soft (C5)' }, { id: 'MEDIUM', label: 'Medium (C3)' }, { id: 'HARD', label: 'Hard (C1)' }]).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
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

          <button
            className="theme-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle Daylight FIA Sheet theme"
          >
            {theme === 'dark' ? 'Daylight Sheet' : 'Night Race'}
          </button>
        </div>
      </header>

      {error && (
        <div style={{ padding: '10px 16px', background: '#260b0b', color: '#ff8a8a', borderBottom: '1px solid #5c1919' }}>
          {error}
        </div>
      )}

      <main className="broadcast-grid">
        {/* Left: Live Timing Tower */}
        <aside className="tower-pane">
          <div className="tower-header">
            <span>Timing Tower</span>
            <span className="tower-hint">Click P1 · +CMP</span>
          </div>
          <div className="tower-list">
            {standings.map((row) => {
              const isPrimary = row.id === driver1;
              const isCompare = !isPrimary && compareDrivers.includes(row.id);
              return (
                <div
                  key={row.id}
                  className={`tower-row ${isPrimary ? 'is-primary' : ''}`}
                >
                  <button
                    className="tower-focus-btn"
                    onClick={() => setDriver1(row.id)}
                    aria-label={`Set ${row.name} as primary driver`}
                  >
                    <span className="tower-pos">{row.pos}</span>
                    <span className="tower-pip" style={{ background: row.color }} />
                    <div>
                      <div className="tower-driver">
                        <span>{row.id}</span>
                        {isPrimary && <span className="tower-tag">P1</span>}
                      </div>
                      <div className="tower-team">{row.team}</div>
                    </div>
                    <div>
                      <div className="tower-time">{row.lapTimeFormatted}</div>
                      <div className="tower-gap">{row.gapSec === 0 ? 'LEADER' : `+${row.gapSec.toFixed(3)}s`}</div>
                    </div>
                  </button>
                  {!isPrimary && (
                    <button
                      className={`cmp-toggle-btn ${isCompare ? 'active' : ''}`}
                      onClick={() => toggleCompareDriver(row.id)}
                      aria-label={`${isCompare ? 'Remove' : 'Add'} ${row.id} comparison`}
                    >
                      {isCompare ? 'CMP' : '+'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center: 3D Circuit Stage + Floating Telemetry Pod */}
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

          <div className="canvas-stage-wrap">
            {loading ? (
              <div className="canvas-wrap" style={{ display: 'grid', placeItems: 'center', color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                Loading 3D telemetry...
              </div>
            ) : (
              <TrackScene3D
                primary={primary}
                comparison={comparison}
                comparisons={comparisons}
                sampleIndex={sampleIndex}
                playing={playing}
                playbackSpeed={playbackSpeed}
                onProgressTick={setSampleIndex}
                colorMode={colorMode}
                cameraPreset={cameraPreset}
                trackView={trackView}
                theme={theme}
              />
            )}

            {/* Floating Broadcast Telemetry Pod */}
            <div className="telemetry-pod">
              <div>
                <div>
                  <span className="pod-speed">{currentSample ? currentSample.speed : '--'}</span>
                  <span className="pod-unit">km/h</span>
                </div>
                <div className="rpm-leds" aria-label="RPM shift lights">
                  {Array.from({ length: 12 }).map((_, i) => {
                    const lit = i < activeLeds;
                    const ledColor = i < 4 ? 'var(--emerald)' : i < 8 ? 'var(--f1-red)' : 'var(--cyan)';
                    return (
                      <span
                        key={i}
                        className="rpm-led"
                        style={{ background: lit ? ledColor : 'var(--border)' }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="gear-box">{currentSample ? currentSample.gear : '-'}</div>

              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', fontWeight: 600 }}>
                  {currentSample ? `${currentSample.rpm.toLocaleString()} RPM` : '--'}
                </div>
                <span className={`drs-lamp ${currentSample?.drs ? 'open' : 'closed'}`}>
                  DRS {currentSample?.drs ? 'OPEN' : 'OFF'}
                </span>
              </div>

              <div className="pedal-bars">
                <div className="pedal-col">
                  <div className="pedal-track">
                    <div className="pedal-fill" style={{ height: `${currentSample?.throttle ?? 0}%`, background: 'var(--emerald)' }} />
                  </div>
                  <span>THR</span>
                </div>
                <div className="pedal-col">
                  <div className="pedal-track">
                    <div className="pedal-fill" style={{ height: `${currentSample?.brake ?? 0}%`, background: 'var(--f1-red)' }} />
                  </div>
                  <span>BRK</span>
                </div>
              </div>
            </div>
          </div>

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
                    <span style={{ color: 'var(--emerald-text)' }}>Full Throttle</span>
                    {' · '}
                    <span style={{ color: 'var(--amber)' }}>Coast</span>
                    {' · '}
                    <span style={{ color: 'var(--f1-red)' }}>Braking</span>
                  </>
                )}
              </div>
              <div>Distance: {currentSample ? `${currentSample.distanceM} m` : '--'}</div>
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

        {/* Right: Garage Telemetry Wall */}
        <aside className="telemetry-pane">
          <TelemetryCharts
            primary={primary}
            comparison={comparison}
            comparisons={comparisons}
            deltaSeries={telemetry?.deltaSeries}
            sampleIndex={sampleIndex}
            onScrub={(idx) => {
              setPlaying(false);
              setSampleIndex(idx);
            }}
          />

          <div className="garage-bottom">
            <GForceCircle samples={primary?.samples} sampleIndex={sampleIndex} />

            {primary?.sectors && (
              <div className="sector-stack">
                {primary.sectors.map((sec, idx) => {
                  const cmpSec = comparison?.sectors?.[idx] ?? sec;
                  const faster = sec <= cmpSec;
                  return (
                    <div key={idx}>
                      <div className="sector-row-item">
                        <span className="sector-label">Sector {idx + 1}</span>
                        <strong>{sec.toFixed(3)}s</strong>
                      </div>
                      <div
                        className="sector-bar"
                        style={{ background: faster ? 'var(--emerald)' : 'var(--amber)' }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tyre Degradation & Pit Strategy */}
          {primary?.tyre && (
            <div className="strategy-panel">
              <div className="strategy-header">
                <span className="strategy-title">
                  <span className="driver-swatch" style={{ background: primary.tyre.color }} />
                  Tyre Deg · {primary.tyre.label} ({primary.tyre.tempC}°C)
                </span>
                <select
                  className="strategy-select"
                  aria-label="Pit strategy"
                  value={selectedStrategy}
                  onChange={(e) => setSelectedStrategy(e.target.value)}
                >
                  {strategies.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="strategy-metrics">
                <span>Wear: <strong>-{primary.tyre.degPerLapPct}%/lap</strong></span>
                <span>Pace Loss: <strong>+{primary.tyre.timeLossPerLapSec}s/lap</strong></span>
                <span>Stint: <strong>~{primary.tyre.optimalStintLaps} laps</strong></span>
              </div>

              {(() => {
                const activeStrat = strategies.find((s) => s.id === selectedStrategy) || strategies[0];
                const totalLaps = telemetry?.circuit?.totalLaps || 53;
                if (!activeStrat) return null;
                const bounds = [0, ...activeStrat.pitLaps, totalLaps];
                const colorMap = { SOFT: '#e84a27', MEDIUM: '#f59e0b', HARD: '#d4cfc4' };
                return (
                  <div className="stint-bar-wrap">
                    <div className="stint-bar">
                      {activeStrat.stints.map((stintComp, idx) => {
                        const laps = bounds[idx + 1] - bounds[idx];
                        const pct = (laps / totalLaps) * 100;
                        return (
                          <div
                            key={idx}
                            className="stint-seg"
                            style={{ width: `${pct}%`, background: colorMap[stintComp] || '#e84a27' }}
                            title={`Stint ${idx + 1}: ${stintComp} (${laps} laps)`}
                          />
                        );
                      })}
                    </div>
                    <div className="stint-caption">
                      Pit Window: {activeStrat.pitLaps.map((l) => `Lap ${l}`).join(' · ')} ({totalLaps} laps)
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
