import './AQILegend.css';

const LEGEND_ITEMS = [
  { color: '#009966', label: 'Good', range: 'AQI 0–50' },
  { color: '#ffde33', label: 'Moderate', range: 'AQI 51–100' },
  { color: '#ff9933', label: 'Unhealthy for Sensitive Groups', range: 'AQI 101–150' },
  { color: '#cc0033', label: 'Unhealthy', range: 'AQI 151–200' },
  { color: '#660099', label: 'Very Unhealthy', range: 'AQI 201–300' },
  { color: '#7e0023', label: 'Hazardous', range: 'AQI 301+' },
];

export default function AQILegend({ currentStats }) {
  return (
    <div className="aqi-panel">
      <div className="aqi-panel-header">
        <span className="aqi-panel-title">Air Quality Index</span>
      </div>

      <div className="aqi-legend-items">
        {LEGEND_ITEMS.map((item) => (
          <div key={item.label} className="aqi-legend-row">
            <span className="aqi-swatch" style={{ background: item.color }} />
            <div className="aqi-legend-text">
              <span className="aqi-legend-label">{item.label}</span>
              <span className="aqi-legend-range">{item.range}</span>
            </div>
          </div>
        ))}
      </div>

      {currentStats && (
        <div className="aqi-stats">
          <div className="aqi-stat-row">
            <span className="aqi-stat-label">Peak AQI</span>
            <span className="aqi-stat-value aqi-hazardous">{currentStats.peak}</span>
          </div>
          <div className="aqi-stat-row">
            <span className="aqi-stat-label">Affected Area</span>
            <span className="aqi-stat-value">{currentStats.area}</span>
          </div>
        </div>
      )}

      <div className="aqi-footnote">
        Model: Smoke AOD → AQI est.
      </div>
    </div>
  );
}
