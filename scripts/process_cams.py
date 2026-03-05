#!/usr/bin/env python3
"""
process_cams.py — Download and process CAMS (Copernicus Atmosphere Monitoring Service)
AOD/PM2.5 data from the ADS (Atmosphere Data Store) for a pollution event.

Usage:
    pip install cdsapi xarray netCDF4 cf_xarray numpy
    python scripts/process_cams.py --start 2023-06-07 --end 2023-06-12 --output public/data

Prerequisites:
    1. Register at https://ads.atmosphere.copernicus.eu/
    2. Install the ADS API key at ~/.adsapirc:
       url: https://ads.atmosphere.copernicus.eu/api/v2
       key: <your-uid>:<your-api-key>

Output:
    - public/data/YYYY-MM-DDTHH.json  — one file per hour, each containing
      a list of [longitude, latitude, aod_value] arrays
    - public/data/index.json          — ordered list of frame metadata
"""

import argparse
import json
import os
import sys
from datetime import datetime, timedelta

try:
    import xarray as xr
    import numpy as np
    import cf_xarray  # noqa: F401 — registers cf accessor on xr.Dataset
except ImportError as e:
    sys.exit(
        f"Missing dependency: {e}\n"
        "Run: pip install xarray netCDF4 cf_xarray numpy"
    )


# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

VARIABLE = "total_aerosol_optical_depth_550nm"   # AOD at 550 nm (proxy for PM2.5)
DATASET = "cams-global-atmospheric-composition-forecasts"

# Bounding box covering Eastern North America (for the 2023 wildfire event)
AREA = [65, -105, 25, -55]   # [North, West, South, East] in degrees

AOD_THRESHOLD = 0.08   # filter grid points below this value (reduces file size)


# ---------------------------------------------------------------------------
# Download helpers
# ---------------------------------------------------------------------------

def download_cams(start: datetime, end: datetime, output_nc: str) -> None:
    """Download CAMS forecast data via the ADS API."""
    try:
        import cdsapi
    except ImportError:
        sys.exit("Missing dependency: cdsapi\nRun: pip install cdsapi")

    c = cdsapi.Client()

    # Build list of dates and times
    dates = []
    current = start
    while current <= end:
        dates.append(current.strftime("%Y-%m-%d"))
        current += timedelta(days=1)

    hours = [f"{h:02d}:00" for h in range(0, 24, 3)]   # 8 steps/day at 3-hourly

    print(f"Requesting CAMS data: {dates[0]} – {dates[-1]}")
    c.retrieve(
        DATASET,
        {
            "date": "/".join(dates),
            "time": hours,
            "leadtime_hour": "0",
            "type": "forecast",
            "format": "netcdf",
            "variable": [VARIABLE],
            "area": AREA,
        },
        output_nc,
    )
    print(f"Downloaded: {output_nc}")


# ---------------------------------------------------------------------------
# Processing helpers
# ---------------------------------------------------------------------------

def nc_to_json_frames(nc_path: str, output_dir: str) -> list[dict]:
    """
    Convert a NetCDF file produced by CAMS ADS into per-hour JSON frame files.

    Returns a list of frame metadata dicts (suitable for index.json).
    """
    os.makedirs(output_dir, exist_ok=True)

    ds = xr.open_dataset(nc_path, engine="netcdf4")

    # Attempt to auto-detect coordinate names via cf_xarray
    try:
        lat_name = ds.cf["latitude"].name
        lon_name = ds.cf["longitude"].name
        time_name = ds.cf["time"].name
    except (KeyError, AttributeError):
        # Fall back to common names
        lat_name = next((n for n in ds.coords if n in ("lat", "latitude")), "latitude")
        lon_name = next((n for n in ds.coords if n in ("lon", "longitude")), "longitude")
        time_name = next((n for n in ds.coords if n in ("time", "valid_time")), "time")

    # Choose the AOD variable (first matching name)
    aod_candidates = [VARIABLE, "aod550", "aod_550nm", "total_aod", "od550aer"]
    aod_var = next((v for v in aod_candidates if v in ds.data_vars), list(ds.data_vars)[0])
    print(f"Using variable: {aod_var}")

    frames_meta = []

    for t in ds[time_name].values:
        frame = ds[aod_var].sel({time_name: t})

        lats = frame[lat_name].values
        lons = frame[lon_name].values

        # Vectorised extraction — much faster than nested Python loops
        lon_grid, lat_grid = np.meshgrid(lons, lats)
        values = frame.values.astype(float)

        mask = values > AOD_THRESHOLD
        pts_lon = lon_grid[mask].tolist()
        pts_lat = lat_grid[mask].tolist()
        pts_val = values[mask].tolist()

        points = [
            [round(lo, 2), round(la, 2), round(v, 4)]
            for lo, la, v in zip(pts_lon, pts_lat, pts_val)
        ]

        # Parse timestamp
        ts = np.datetime64(t, "s").astype("datetime64[s]").astype(datetime)
        filename = ts.strftime("%Y-%m-%dT%H") + ".json"
        filepath = os.path.join(output_dir, filename)

        with open(filepath, "w", encoding="utf-8") as fh:
            json.dump(points, fh, separators=(",", ":"))

        frames_meta.append({
            "timestamp": ts.strftime("%Y-%m-%dT%H:%M:%S"),
            "label": ts.strftime("%b %d, %H:%M UTC"),
            "file": f"data/{filename}",
        })
        print(f"  {filename}: {len(points)} points")

    ds.close()
    return frames_meta


def write_index(frames_meta: list[dict], output_dir: str) -> None:
    index_path = os.path.join(output_dir, "index.json")
    with open(index_path, "w", encoding="utf-8") as fh:
        json.dump(frames_meta, fh, indent=2)
    print(f"Frame index written: {index_path}")


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Process CAMS ADS data into per-frame JSON files for the frontend."
    )
    parser.add_argument(
        "--start",
        default="2023-06-07",
        help="Start date YYYY-MM-DD (default: 2023-06-07)",
    )
    parser.add_argument(
        "--end",
        default="2023-06-12",
        help="End date YYYY-MM-DD (default: 2023-06-12)",
    )
    parser.add_argument(
        "--nc",
        default="cams_aod.nc",
        help="Path to download or read the NetCDF file (default: cams_aod.nc)",
    )
    parser.add_argument(
        "--output",
        default="public/data",
        help="Output directory for JSON frames (default: public/data)",
    )
    parser.add_argument(
        "--skip-download",
        action="store_true",
        help="Skip downloading; process an existing NetCDF file specified by --nc",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    start = datetime.strptime(args.start, "%Y-%m-%d")
    end = datetime.strptime(args.end, "%Y-%m-%d")

    if not args.skip_download:
        download_cams(start, end, args.nc)
    else:
        if not os.path.exists(args.nc):
            sys.exit(f"NetCDF file not found: {args.nc}")
        print(f"Skipping download, processing existing file: {args.nc}")

    frames_meta = nc_to_json_frames(args.nc, args.output)
    write_index(frames_meta, args.output)

    print(f"\nDone. {len(frames_meta)} frames written to {args.output}/")


if __name__ == "__main__":
    main()
