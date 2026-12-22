import React, { useState } from 'react';

function buildPolyline(samples, valueFn, width, height, minVal, maxVal, padLeft = 28) {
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

function buildAreaPath(samples, valueFn, width, height, minVal, maxVal, padLeft = 28) {
  const n = samples.length;
  if (!n) return '';
  const pts = buildPolyline(samples, valueFn, width, height, minVal, maxVal, padLeft);
  const lastX = width;
  const baseY = height - 5;
  return `M ${padLeft},${baseY} L ${pts.replace(/ /g, ' L ')} L ${lastX},${baseY} Z`;
}

export default function TelemetryCharts({ primary, comparison, sampleIndex, onScrub }) {
  const [hoverIndex, setHoverIndex] = useState(null);

  if (!primary?.samples?.length) return null;

  const width = 540;
  const padLeft = 28;
  const n = primary.samples.length;
  const activeIdx = hoverIndex !== null ? hoverIndex : sampleIndex;
  const cursorX = padLeft + (sampleIndex / Math.max(1, n - 1)) * (width - padLeft);
  const hoverX = hoverIndex !== null ? padLeft + (hoverIndex / Math.max(1, n - 1)) * (width - padLeft) : null;

  const pSample = primary.samples[activeIdx] || primary.samples[0];
  const cSample = comparison?.samples?.[activeIdx];

  const idxFromEvent = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * width;
    const ratio = Math.max(0, Math.min(1, (clickX - padLeft) / (width - padLeft)));
    return Math.round(ratio * (n - 1));
  };

  const handleSvgClick = (e) => onScrub(idxFromEvent(e));
  const handleMouseMove = (e) => setHoverIndex(idxFromEvent(e));
  const handleMouseLeave = () => setHoverIndex(null);

  return (
    <div className="charts-stack">
      {/* Speed Trace */}
      <div className="chart-panel">
        <div className="chart-header">
          <span>
            Speed (km/h)
            {hoverIndex !== null && (
              <span style={{ color: 'var(--cyan)', marginLeft: '8px' }}>
                @{pSample.distanceM}m
              </span>
            )}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
            <span className="driver-tag-inline">
              <span className="driver-swatch" style={{ background: primary.driver.color }} />
              {primary.driver.id} {pSample.speed}
            </span>
            {cSample && (
              <span className="driver-tag-inline">
                <span className="driver-swatch" style={{ background: comparison.driver.color }} />
                {comparison.driver.id} {cSample.speed}
              </span>
            )}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${width} 112`}
          width="100%"
          height="112"
          onClick={handleSvgClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{ cursor: 'crosshair' }}
        >
          <defs>
            <linearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primary.driver.color} stopOpacity="0.34" />
              <stop offset="100%" stopColor={primary.driver.color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[340, 220, 100].map((val) => {
            const norm = (val - 60) / (360 - 60);
            const y = 112 - norm * 102 - 5;
            return (
              <g key={val}>
                <text x="0" y={y + 3} fill="#646d7d" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {val}
                </text>
                <line x1={padLeft} y1={y} x2={width} y2={y} stroke="#1d2029" strokeDasharray="2 3" />
              </g>
            );
          })}
          <path d={buildAreaPath(primary.samples, (s) => s.speed, width, 112, 60, 360, padLeft)} fill="url(#speedFill)" />
          {comparison?.samples && (
            <polyline
              fill="none"
              stroke={comparison.driver.color}
              strokeWidth="1.5"
              strokeDasharray="4 3"
              opacity="0.85"
              points={buildPolyline(comparison.samples, (s) => s.speed, width, 112, 60, 360, padLeft)}
            />
          )}
          <polyline
            fill="none"
            stroke={primary.driver.color}
            strokeWidth="2.3"
            points={buildPolyline(primary.samples, (s) => s.speed, width, 112, 60, 360, padLeft)}
          />
          {hoverX !== null && (
            <line x1={hoverX} y1="0" x2={hoverX} y2="112" stroke="#00d2be" strokeWidth="1" strokeDasharray="3 2" />
          )}
          <line x1={cursorX} y1="0" x2={cursorX} y2="112" stroke="#f1f3f5" strokeWidth="1.2" opacity="0.85" />
        </svg>
      </div>

      {/* Throttle & Brake */}
      <div className="chart-panel">
        <div className="chart-header">
          <span>Throttle &amp; Brake (%)</span>
          <span>
            <strong style={{ color: '#00e676' }}>THR {pSample.throttle}%</strong>
            {' · '}
            <strong style={{ color: '#ff2a2a' }}>BRK {pSample.brake}%</strong>
          </span>
        </div>
        <svg
          viewBox={`0 0 ${width} 84`}
          width="100%"
          height="84"
          onClick={handleSvgClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{ cursor: 'crosshair' }}
        >
          {[100, 50, 0].map((val) => {
            const y = 84 - (val / 100) * 74 - 5;
            return (
              <g key={val}>
                <text x="0" y={y + 3} fill="#646d7d" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {val}
                </text>
                <line x1={padLeft} y1={y} x2={width} y2={y} stroke="#1d2029" strokeDasharray="2 3" />
              </g>
            );
          })}
          <polyline
            fill="none"
            stroke="#00e676"
            strokeWidth="1.8"
            points={buildPolyline(primary.samples, (s) => s.throttle, width, 84, 0, 100, padLeft)}
          />
          <polyline
            fill="none"
            stroke="#ff2a2a"
            strokeWidth="1.8"
            points={buildPolyline(primary.samples, (s) => s.brake, width, 84, 0, 100, padLeft)}
          />
          {hoverX !== null && (
            <line x1={hoverX} y1="0" x2={hoverX} y2="84" stroke="#00d2be" strokeWidth="1" strokeDasharray="3 2" />
          )}
          <line x1={cursorX} y1="0" x2={cursorX} y2="84" stroke="#f1f3f5" strokeWidth="1.2" opacity="0.85" />
        </svg>
      </div>

      {/* Gear & Lateral G */}
      <div className="chart-panel">
        <div className="chart-header">
          <span>Gear (1–8) &amp; Lateral G</span>
          <span>
            <strong style={{ color: '#ffb800' }}>G{pSample.gear}</strong>
            {' · '}
            <strong style={{ color: '#00d2be' }}>{pSample.latG}G</strong>
          </span>
        </div>
        <svg
          viewBox={`0 0 ${width} 76`}
          width="100%"
          height="76"
          onClick={handleSvgClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{ cursor: 'crosshair' }}
        >
          {[8, 4].map((val) => {
            const y = 76 - ((val - 1) / 7) * 66 - 5;
            return (
              <g key={val}>
                <text x="4" y={y + 3} fill="#646d7d" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  G{val}
                </text>
                <line x1={padLeft} y1={y} x2={width} y2={y} stroke="#1d2029" strokeDasharray="2 3" />
              </g>
            );
          })}
          <polyline
            fill="none"
            stroke="#ffb800"
            strokeWidth="1.8"
            points={buildPolyline(primary.samples, (s) => s.gear, width, 76, 1, 8, padLeft)}
          />
          <polyline
            fill="none"
            stroke="#00d2be"
            strokeWidth="1.4"
            opacity="0.8"
            points={buildPolyline(primary.samples, (s) => s.latG, width, 76, 0, 5.5, padLeft)}
          />
          {hoverX !== null && (
            <line x1={hoverX} y1="0" x2={hoverX} y2="76" stroke="#00d2be" strokeWidth="1" strokeDasharray="3 2" />
          )}
          <line x1={cursorX} y1="0" x2={cursorX} y2="76" stroke="#f1f3f5" strokeWidth="1.2" opacity="0.85" />
        </svg>
      </div>
    </div>
  );
}
