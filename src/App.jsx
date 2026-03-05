import { useState, useEffect, useRef, useCallback } from 'react';
import MapView from './components/MapView';
import TimeSlider from './components/TimeSlider';
import AQILegend from './components/AQILegend';
import InfoBanner from './components/InfoBanner';
import { useFrameData } from './hooks/useFrameData';
import './App.css';

const FRAME_INTERVAL_MS = 300; // base interval at 1× speed

// Approximate AQI stats per day of the event
const DAILY_STATS = {
  '2023-06-07': { peak: '156', area: '~450,000 km²' },
  '2023-06-08': { peak: '278', area: '~780,000 km²' },
  '2023-06-09': { peak: '418', area: '~1.1M km²' },
  '2023-06-10': { peak: '484 (NYC)', area: '~1.4M km²' },
  '2023-06-11': { peak: '302', area: '~1.2M km²' },
  '2023-06-12': { peak: '178', area: '~850,000 km²' },
};

export default function App() {
  const [frames, setFrames] = useState(null);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const intervalRef = useRef(null);

  const { getFrameData, preloadAround } = useFrameData(frames);

  // Load frame index
  useEffect(() => {
    fetch('/data/index.json')
      .then(r => r.json())
      .then(setFrames)
      .catch(err => console.error('Failed to load frame index:', err));
  }, []);

  // Preload frames around current position
  useEffect(() => {
    if (frames) preloadAround(currentFrame);
  }, [currentFrame, frames, preloadAround]);

  // Playback logic
  const stopPlayback = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startPlayback = useCallback(() => {
    stopPlayback();
    intervalRef.current = setInterval(() => {
      setCurrentFrame(f => {
        if (f >= (frames?.length ?? 1) - 1) {
          stopPlayback();
          setIsPlaying(false);
          return f;
        }
        return f + 1;
      });
    }, FRAME_INTERVAL_MS / speed);
  }, [frames, speed, stopPlayback]);

  useEffect(() => {
    if (isPlaying) {
      startPlayback();
    } else {
      stopPlayback();
    }
    return stopPlayback;
  }, [isPlaying, speed, startPlayback, stopPlayback]);

  const handlePlayPause = useCallback(() => {
    setIsPlaying(p => {
      if (!p && frames && currentFrame >= frames.length - 1) {
        setCurrentFrame(0);
      }
      return !p;
    });
  }, [frames, currentFrame]);

  const handleFrameChange = useCallback((frame) => {
    setCurrentFrame(frame);
    if (isPlaying) {
      stopPlayback();
      setIsPlaying(false);
    }
  }, [isPlaying, stopPlayback]);

  const frameData = getFrameData(currentFrame);

  const currentStats = frames
    ? DAILY_STATS[frames[currentFrame]?.timestamp?.slice(0, 10)]
    : null;

  return (
    <div className="app">
      <MapView frameData={frameData} />
      <InfoBanner />
      <AQILegend currentStats={currentStats} />
      {frames && (
        <TimeSlider
          frames={frames}
          currentFrame={currentFrame}
          onFrameChange={handleFrameChange}
          isPlaying={isPlaying}
          onPlayPause={handlePlayPause}
          speed={speed}
          onSpeedChange={setSpeed}
        />
      )}
      {!frames && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
          <span>Loading event data…</span>
        </div>
      )}
    </div>
  );
}
