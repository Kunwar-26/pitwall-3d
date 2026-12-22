import React from 'react';

function buildPolyline(samples, valueFn, width, height, minVal, maxVal) {
  const n = samples.length;
  if (!n) return '';
  return samples
    .map((s, i) => {
      const x = (i / (n - 1)) * width;
      const norm = Math.max(0, Math.min(1, (valueFn(s) - minVal) / (maxVal - minVal || 1)));
      const y = height - norm * (height - 10) - 5;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export default function TelemetryCharts({ primary, comparison, sampleIndex, onScrub }) {
  if (!primary?.samples?.length) return null;

  const width = 560;
  const height = 105;
  const n = primary.samples.length;
  const cursorX = (sampleIndex / Math.max(1, n - 1)) * width;

  const pSample = primary.samples[sampleIndex] || primary.samples[0];
  const cSample = comparison?.samples?.[sampleIndex];

  const handleSvgClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onScrub(Math.round(ratio * (n - 1)));
  };

  return (
    <div className="charts-stack">
      {/* Speed Trace */}
      <div className="chart-box">
        <div className="chart-title">
          <span>Speed Trace (km/h)</span>
          <span>
            <strong style={{ color: primary.driver.color }}>{primary.driver.id}: {pSample.speed}</strong>
            {cSample && (
              <>
                {'  vs  '}
                <strong style={{ color: comparison.driver.color }}>{comparison.driver.id}: {cSample.speed}</strong>
              </>
            )}
          </span>
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="105" onClick={handleSvgClick} style={{ cursor: 'crosshair' }}>
          <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} stroke="#232d40" strokeDasharray="3 3" />
          <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} stroke="#232d40" strokeDasharray="3 3" />
          <line x1="0" y1={height * 0.75} x2={width} y2={height * 0.75} stroke="#232d40" strokeDasharray="3 3" />
          {comparison?.samples && (
            <polyline
              fill="none"
              stroke={comparison.driver.color}
              strokeWidth="1.8"
              strokeDasharray="4 2"
              opacity="0.75"
              points={buildPolyline(comparison.samples, (s) => s.speed, width, height, 60, 360)}
            />
          )}
          <polyline
            fill="none"
            stroke={primary.driver.color}
            strokeWidth="2.4"
            points={buildPolyline(primary.samples, (s) => s.speed, width, height, 60, 360)}
          />
          <line x1={cursorX} y1="0" x2={cursorX} y2={height} stroke="#ffffff" strokeWidth="1.5" opacity="0.8" />
        </svg>
      </div>

      {/* Throttle & Brake */}
      <div className="chart-box">
        <div className="chart-title">
          <span>Throttle &amp; Brake (%)</span>
          <span>
            <strong style={{ color: '#00e676' }}>THR {pSample.throttle}%</strong>
            {' · '}
            <strong style={{ color: '#ff2a2a' }}>BRK {pSample.brake}%</strong>
          </span>
        </div>
        <svg viewBox={`0 0 ${width} 85`} width="100%" height="85" onClick={handleSvgClick} style={{ cursor: 'crosshair' }}>
          <polyline
            fill="none"
            stroke="#00e676"
            strokeWidth="2"
            points={buildPolyline(primary.samples, (s) => s.throttle, width, 85, 0, 100)}
          />
          <polyline
            fill="none"
            stroke="#ff2a2a"
            strokeWidth="2"
            points={buildPolyline(primary.samples, (s) => s.brake, width, 85, 0, 100)}
          />
          <line x1={cursorX} y1="0" x2={cursorX} y2="85" stroke="#ffffff" strokeWidth="1.5" opacity="0.8" />
        </svg>
      </div>

      {/* Gear & Lateral G */}
      <div className="chart-box">
        <div className="chart-title">
          <span>Gear (1–8) &amp; Lateral G</span>
          <span>
            <strong>G{pSample.gear}</strong> · {pSample.rpm.toLocaleString()} RPM · {pSample.latG}G
          </span>
        </div>
        <svg viewBox={`0 0 ${width} 75`} width="100%" height="75" onClick={handleSvgClick} style={{ cursor: 'crosshair' }}>
          <polyline
            fill="none"
            stroke="#ffb800"
            strokeWidth="2"
            points={buildPolyline(primary.samples, (s) => s.gear, width, 75, 1, 8)}
          />
          <polyline
            fill="none"
            stroke="#00d2be"
            strokeWidth="1.6"
            opacity="0.8"
            points={buildPolyline(primary.samples, (s) => s.latG, width, 75, 0, 5.5)}
          />
          <line x1={cursorX} y1="0" x2={cursorX} y2="75" stroke="#ffffff" strokeWidth="1.5" opacity="0.8" />
        </svg>
      </div>
    </div>
  );
}
