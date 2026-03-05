import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { Deck } from '@deck.gl/core';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import 'mapbox-gl/dist/mapbox-gl.css';
import './MapView.css';

// Mapbox public token — set VITE_MAPBOX_TOKEN in your .env file
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

if (!MAPBOX_TOKEN) {
  console.error(
    '[MapView] VITE_MAPBOX_TOKEN is not set. ' +
    'Copy .env.example to .env and add your Mapbox token.'
  );
}

const INITIAL_VIEW_STATE = {
  longitude: -78.0,
  latitude: 44.0,
  zoom: 4.2,
  pitch: 0,
  bearing: 0,
};

// AQI-inspired color range: green → yellow → orange → red → purple → maroon
const COLOR_RANGE = [
  [0, 153, 102, 80],    // green: good
  [255, 222, 51, 130],  // yellow: moderate
  [255, 153, 51, 160],  // orange: unhealthy for sensitive
  [204, 0, 51, 190],    // red: unhealthy
  [102, 0, 153, 210],   // purple: very unhealthy
  [126, 0, 35, 240],    // maroon: hazardous
];

export default function MapView({ frameData }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const deckRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize Mapbox + deck.gl
  useEffect(() => {
    if (!mapContainerRef.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [INITIAL_VIEW_STATE.longitude, INITIAL_VIEW_STATE.latitude],
      zoom: INITIAL_VIEW_STATE.zoom,
      pitch: INITIAL_VIEW_STATE.pitch,
      bearing: INITIAL_VIEW_STATE.bearing,
      antialias: true,
    });

    mapRef.current = map;

    map.on('load', () => {
      setMapLoaded(true);

      // Initialize deck.gl on top of mapbox
      const deck = new Deck({
        canvas: 'deck-canvas',
        width: '100%',
        height: '100%',
        initialViewState: INITIAL_VIEW_STATE,
        controller: false, // let mapbox handle navigation
        layers: [],
        onViewStateChange: ({ viewState }) => {
          map.jumpTo({
            center: [viewState.longitude, viewState.latitude],
            zoom: viewState.zoom,
            bearing: viewState.bearing,
            pitch: viewState.pitch,
          });
        },
      });

      // Sync deck.gl camera with mapbox
      map.on('move', () => {
        const center = map.getCenter();
        deck.setProps({
          viewState: {
            longitude: center.lng,
            latitude: center.lat,
            zoom: map.getZoom(),
            bearing: map.getBearing(),
            pitch: map.getPitch(),
          },
        });
      });

      deckRef.current = deck;
    });

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new mapboxgl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');

    return () => {
      if (deckRef.current) {
        deckRef.current.finalize();
        deckRef.current = null;
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update deck.gl layers when frameData changes
  useEffect(() => {
    if (!deckRef.current || !mapLoaded) return;

    const data = frameData || [];

    const layer = new HeatmapLayer({
      id: 'pollution-heatmap',
      data,
      getPosition: d => [d[0], d[1]],
      getWeight: d => d[2],
      radiusPixels: 45,
      colorRange: COLOR_RANGE,
      intensity: 1.8,
      threshold: 0.05,
      aggregation: 'SUM',
    });

    deckRef.current.setProps({ layers: [layer] });
  }, [frameData, mapLoaded]);

  return (
    <div className="map-wrapper" ref={mapContainerRef}>
      <canvas
        id="deck-canvas"
        className="deck-canvas"
        style={{ pointerEvents: 'none' }}
      />
    </div>
  );
}
