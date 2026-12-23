import React, { useState } from 'react';

function buildPolyline(samples, valueFn, width, height, minVal, maxVal, padLeft = 30) {
  const n = samples.length;
  if (!n) return '';
  const plotW = width - padLeft;
  return samples
    .map((s, i) => {
      const x = padLeft + (i / (n - 1)) * plotW;
      const norm = Math.max(0, Math.min(1, (valueFn(s) - minVal) / (maxVal - minVal || 1)));
      const y = height - norm * (height - 10) - 5;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function buildAreaPath(samples, valueFn, width, height, minVal, maxVal, padLeft = 30) {
  const n = samples.length;
  if (!n) return '';
  const pts = buildPolyline(samples, valueFn, width, height, minVal, maxVal, padLeft);
  const lastX = width;
  const baseY = height - 5;
  return `M ${padLeft},${baseY} L ${pts.replace(/ /g, ' L ')} L ${lastX},${baseY} Z`;
}

export function GForceCircle({ samples, sampleIndex }) {
  if (!samples?.length) return null;
  const idx = Math.max(0, Math.min(samples.length - 1, sampleIndex));
  const curr = samples[idx];
  const prev = samples[(idx - 1 + samples.length) % samples.length];

  // Estimate longitudinal G from speed delta (braking = negative Y, accel = positive Y)
  const dv = curr.speed - prev.speed;
  const longG = Math.max(-5.0, Math.min(2.5, dv * 0.22));
  // Alternate lateral G sign smoothly along lap curvature for visual clarity
  const latSign = Math.sin(idx * 0.14) >= 0 ? 1 : -1;
  const latG = curr.latG * latSign;

  const size = 112;
  const cx = size / 2;
  const cy = size / 2;
  const maxG = 5.5;
  const radius = 44;

  const px = cx + (latG / maxG) * radius;
  const py = cy - (longG / maxG) * radius;

  return (
    <div className="gforce-card">
      <div className="gforce-header">
        <span>G-Force Circle</span>
        <span className="gforce-readout">
          {curr.latG.toFixed(2)}G Lat · {longG >= 0 ? `+${longG.toFixed(1)}` : longG.toFixed(1)}G Long
        </span>
      </div>
      <div className="gforce-body">
        <svg viewBox={`0 0 ${size} ${size}`} width="104" height="104" aria-label="G-Force friction circle">
          <circle cx={cx} cy={cy} r={radius} fill="none" stroke="var(--grid-line)" strokeWidth="1" />
          <circle cx={cx} cy={cy} r={radius * 0.66} fill="none" stroke="var(--grid-line)" strokeDasharray="2 3" strokeWidth="1" />
          <circle cx={cx} cy={cy} r={radius * 0.33} fill="none" stroke="var(--grid-line)" strokeDasharray="2 3" strokeWidth="1" />
          <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="var(--grid-line)" strokeWidth="1" />
          <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="var(--grid-line)" strokeWidth="1" />
          <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--cyan)" strokeWidth="1.8" opacity="0.8" />
          <circle cx={px} cy={py} r="4.5" fill="var(--f1-red)" stroke="var(--text)" strokeWidth="1.2" />
        </svg>
        <div className="gforce-legend">
          <div>Accel (+G)</div>
          <div>Peak Lat: 5.2G</div>
          <div>Brake (-G)</div>
        </div>
      </div>
    </div>
  );
}

export default function TelemetryCharts({ primary, comparison, comparisons = [], deltaSeries, sampleIndex, onScrub }) {
  const [hoverIndex, setHoverIndex] = useState(null);

  if (!primary?.samples?.length) return null;

  const width = 540;
  const padLeft = 30;
  const n = primary.samples.length;
  const activeIdx = hoverIndex !== null ? hoverIndex : sampleIndex;
  const cursorX = padLeft + (sampleIndex / Math.max(1, n - 1)) * (width - padLeft);
  const hoverX = hoverIndex !== null ? padLeft + (hoverIndex / Math.max(1, n - 1)) * (width - padLeft) : null;

  const pSample = primary.samples[activeIdx] || primary.samples[0];
  const activeComparisons = comparisons.length ? comparisons : comparison ? [comparison] : [];
  const dSample = deltaSeries?.[activeIdx]?.deltaSec ?? 0;

  const idxFromEvent = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * width;
    const ratio = Math.max(0, Math.min(1, (clickX - padLeft) / (width - padLeft)));
    return Math.round(ratio * (n - 1));
  };

  const handleSvgClick = (e) => onScrub(idxFromEvent(e));
  const handleMouseMove = (e) => setHoverIndex(idxFromEvent(e));
  const handleMouseLeave = () => setHoverIndex(null);

  const deltaMin = deltaSeries?.length ? Math.min(-0.5, ...deltaSeries.map((d) => d.deltaSec)) : -1;
  const deltaMax = deltaSeries?.length ? Math.max(0.5, ...deltaSeries.map((d) => d.deltaSec)) : 1;
  const zeroY = 70 - ((0 - deltaMin) / (deltaMax - deltaMin || 1)) * 60 - 5;

  return (
    <div className="charts-stack">
      {/* Speed Trace */}
      <div className="chart-panel">
        <div className="chart-header">
          <span>
            Speed (km/h)
            {hoverIndex !== null && (
              <span style={{ color: 'var(--cyan)', marginLeft: '8px' }}>@{pSample.distanceM}m</span>
            )}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="driver-tag-inline">
              <span className="driver-swatch" style={{ background: primary.driver.color }} />
              {primary.driver.id} {pSample.speed}
            </span>
            {activeComparisons.map((cmp) => {
              const s = cmp.samples?.[activeIdx];
              if (!s) return null;
              return (
                <span key={cmp.driver.id} className="driver-tag-inline">
                  <span className="driver-swatch" style={{ background: cmp.driver.color }} />
                  {cmp.driver.id} {s.speed}
                </span>
              );
            })}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${width} 98`}
          width="100%"
          height="98"
          onClick={handleSvgClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{ cursor: 'crosshair' }}
        >
          <defs>
            <linearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primary.driver.color} stopOpacity="0.32" />
              <stop offset="100%" stopColor={primary.driver.color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[340, 220, 100].map((val) => {
            const norm = (val - 60) / (360 - 60);
            const y = 98 - norm * 88 - 5;
            return (
              <g key={val}>
                <text x="0" y={y + 3} fill="var(--axis-text)" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {val}
                </text>
                <line x1={padLeft} y1={y} x2={width} y2={y} stroke="var(--grid-line)" strokeDasharray="2 3" />
              </g>
            );
          })}
          <path d={buildAreaPath(primary.samples, (s) => s.speed, width, 98, 60, 360, padLeft)} fill="url(#speedFill)" />
          {activeComparisons.map((cmp) => (
            <polyline
              key={cmp.driver.id}
              fill="none"
              stroke={cmp.driver.color}
              strokeWidth="1.5"
              strokeDasharray="4 3"
              opacity="0.88"
              points={buildPolyline(cmp.samples, (s) => s.speed, width, 98, 60, 360, padLeft)}
            />
          ))}
          <polyline
            fill="none"
            stroke={primary.driver.color}
            strokeWidth="2.2"
            points={buildPolyline(primary.samples, (s) => s.speed, width, 98, 60, 360, padLeft)}
          />
          {hoverX !== null && (
            <line x1={hoverX} y1="0" x2={hoverX} y2="98" stroke="var(--cyan)" strokeWidth="1" strokeDasharray="3 2" />
          )}
          <line x1={cursorX} y1="0" x2={cursorX} y2="98" stroke="var(--text)" strokeWidth="1.2" opacity="0.8" />
        </svg>
      </div>

      {/* Live Delta Trace */}
      {deltaSeries?.length > 0 && (
        <div className="chart-panel">
          <div className="chart-header">
            <span>Delta vs {comparison?.driver?.id || '--'} (s)</span>
            <span style={{ color: dSample <= 0 ? 'var(--emerald-text)' : 'var(--f1-red-text)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
              {dSample > 0 ? `+${dSample.toFixed(3)}s` : `${dSample.toFixed(3)}s`}
            </span>
          </div>
          <svg
            viewBox={`0 0 ${width} 70`}
            width="100%"
            height="70"
            onClick={handleSvgClick}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ cursor: 'crosshair' }}
          >
            <text x="0" y={zeroY + 3} fill="var(--axis-text)" fontSize="9" fontFamily="JetBrains Mono, monospace">
              0.0
            </text>
            <line x1={padLeft} y1={zeroY} x2={width} y2={zeroY} stroke="var(--border-strong)" strokeDasharray="3 3" />
            <polyline
              fill="none"
              stroke="var(--cyan)"
              strokeWidth="1.9"
              points={buildPolyline(deltaSeries, (d) => d.deltaSec, width, 70, deltaMin, deltaMax, padLeft)}
            />
            {hoverX !== null && (
              <line x1={hoverX} y1="0" x2={hoverX} y2="70" stroke="var(--cyan)" strokeWidth="1" strokeDasharray="3 2" />
            )}
            <line x1={cursorX} y1="0" x2={cursorX} y2="70" stroke="var(--text)" strokeWidth="1.2" opacity="0.8" />
          </svg>
        </div>
      )}

      {/* Throttle & Brake */}
      <div className="chart-panel">
        <div className="chart-header">
          <span>Throttle &amp; Brake (%)</span>
          <span style={{ fontFamily: 'var(--font-mono)' }}>
            <strong style={{ color: 'var(--emerald-text)' }}>THR {pSample.throttle}%</strong>
            {' · '}
            <strong style={{ color: 'var(--f1-red-text)' }}>BRK {pSample.brake}%</strong>
          </span>
        </div>
        <svg
          viewBox={`0 0 ${width} 74`}
          width="100%"
          height="74"
          onClick={handleSvgClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{ cursor: 'crosshair' }}
        >
          {[100, 0].map((val) => {
            const y = 74 - (val / 100) * 64 - 5;
            return (
              <g key={val}>
                <text x="0" y={y + 3} fill="var(--axis-text)" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {val}
                </text>
                <line x1={padLeft} y1={y} x2={width} y2={y} stroke="var(--grid-line)" strokeDasharray="2 3" />
              </g>
            );
          })}
          <polyline
            fill="none"
            stroke="var(--emerald)"
            strokeWidth="1.8"
            points={buildPolyline(primary.samples, (s) => s.throttle, width, 74, 0, 100, padLeft)}
          />
          <polyline
            fill="none"
            stroke="var(--f1-red)"
            strokeWidth="1.8"
            points={buildPolyline(primary.samples, (s) => s.brake, width, 74, 0, 100, padLeft)}
          />
          {hoverX !== null && (
            <line x1={hoverX} y1="0" x2={hoverX} y2="74" stroke="var(--cyan)" strokeWidth="1" strokeDasharray="3 2" />
          )}
          <line x1={cursorX} y1="0" x2={cursorX} y2="74" stroke="var(--text)" strokeWidth="1.2" opacity="0.8" />
        </svg>
      </div>
    </div>
  );
}
