import './InfoBanner.css';

export default function InfoBanner() {
  return (
    <div className="info-banner">
      <div className="info-banner-content">
        <h1 className="info-banner-title">
          🇨🇦 2023 Canadian Wildfire Smoke
        </h1>
        <p className="info-banner-subtitle">
          June 7–12 · Record-breaking AQI on the US East Coast
        </p>
      </div>
      <div className="info-banner-disclaimer">
        ⚠ Simulated data · Not for safety decisions
      </div>
    </div>
  );
}
