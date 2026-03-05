# 🔥 Pollution Event Visualization

Interactive time-lapse visualization of the **2023 Canadian Wildfire Smoke Event** (June 7–12), which drove record-breaking AQI readings on the US East Coast.

**[Live Demo →](#)** · Built with Mapbox GL JS + deck.gl + React

---

## Features

- 🗺 **Full-screen Mapbox dark-theme map** with deck.gl HeatmapLayer overlay
- ⏱ **36-frame time-lapse** (every 4 hours, June 7–12 2023)
- ▶ **Play / Pause / Speed control** (0.5×, 1×, 2×, 4×)
- 🎚 **Interactive time slider** with frame scrubbing
- 📊 **AQI legend panel** with per-day peak statistics
- ⚡ **Preloaded frames** for smooth playback

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- A free [Mapbox access token](https://account.mapbox.com/)

### Installation

```bash
git clone https://github.com/ckLXHL/Pollution-Event-Vis.git
cd Pollution-Event-Vis
npm install
```

### Configuration

```bash
cp .env.example .env
# Edit .env and set your Mapbox token:
# VITE_MAPBOX_TOKEN=pk.eyJ1...
```

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

---

## Data Pipeline (Real CAMS Data)

The repository ships with **simulated** data to demonstrate the visualization without requiring an ADS API key. To replace it with real Copernicus CAMS data:

### 1. Register & Configure ADS API

1. Create a free account at [https://ads.atmosphere.copernicus.eu/](https://ads.atmosphere.copernicus.eu/)
2. Copy your API key and create `~/.adsapirc`:
   ```
   url: https://ads.atmosphere.copernicus.eu/api/v2
   key: <your-uid>:<your-api-key>
   ```

### 2. Install Python Dependencies

```bash
pip install cdsapi xarray netCDF4 cf_xarray numpy
```

### 3. Run the Processing Script

```bash
python scripts/process_cams.py \
  --start 2023-06-07 \
  --end 2023-06-12 \
  --output public/data
```

This downloads AOD data (~500 MB NetCDF), processes it into per-frame JSON files, and writes `public/data/index.json`.

For an existing NetCDF file:

```bash
python scripts/process_cams.py \
  --skip-download \
  --nc /path/to/cams_aod.nc \
  --output public/data
```

---

## Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel --prod
```

Set `VITE_MAPBOX_TOKEN` in Vercel's environment variables panel.

### Cloudflare Pages

```
Build command: npm run build
Output directory: dist
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Map | [Mapbox GL JS](https://docs.mapbox.com/mapbox-gl-js/) |
| Data Rendering | [deck.gl](https://deck.gl/) HeatmapLayer |
| Frontend | React 19 + Vite |
| Data Processing | Python + xarray + cf_xarray |
| Data Source | [CAMS ADS](https://ads.atmosphere.copernicus.eu/) |
| Deployment | Vercel / Cloudflare Pages |

---

## Disclaimer

> ⚠ The default dataset is **simulated/modeled data** intended for demonstration only. It is not suitable for health or safety decisions. Real CAMS data is labeled as atmospheric model output, not direct measurements.

Data source when using real CAMS data: **Copernicus Atmosphere Monitoring Service (CAMS)** — [https://atmosphere.copernicus.eu/](https://atmosphere.copernicus.eu/)

---

## License

MIT
