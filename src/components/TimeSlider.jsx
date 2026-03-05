import { useRef, useCallback } from 'react';
import './TimeSlider.css';

const SPEEDS = [0.5, 1, 2, 4];

export default function TimeSlider({
  frames,
  currentFrame,
  onFrameChange,
  isPlaying,
  onPlayPause,
  speed,
  onSpeedChange,
}) {
  const sliderRef = useRef(null);

  const handleSliderChange = useCallback((e) => {
    onFrameChange(parseInt(e.target.value, 10));
  }, [onFrameChange]);

  const handleSliderClick = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const frame = Math.round(ratio * (frames.length - 1));
    onFrameChange(Math.max(0, Math.min(frames.length - 1, frame)));
  }, [frames, onFrameChange]);

  const cycleSpeed = useCallback(() => {
    const idx = SPEEDS.indexOf(speed);
    onSpeedChange(SPEEDS[(idx + 1) % SPEEDS.length]);
  }, [speed, onSpeedChange]);

  if (!frames || frames.length === 0) return null;

  const current = frames[currentFrame];
  const progress = ((currentFrame) / (frames.length - 1)) * 100;

  return (
    <div className="timeline-container">
      <div className="timeline-header">
        <span className="timeline-event-label">
          🔥 2023 Canadian Wildfire Smoke Event
        </span>
        <span className="timeline-current-time">{current?.label}</span>
      </div>

      <div className="timeline-controls">
        <button
          className="play-btn"
          onClick={onPlayPause}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <div className="slider-track-wrapper" onClick={handleSliderClick}>
          <div className="slider-progress-fill" style={{ width: `${progress}%` }} />
          <input
            ref={sliderRef}
            className="timeline-slider"
            type="range"
            min={0}
            max={frames.length - 1}
            value={currentFrame}
            onChange={handleSliderChange}
            aria-label="Time frame"
          />
        </div>

        <button
          className="speed-btn"
          onClick={cycleSpeed}
          aria-label={`Playback speed: ${speed}x`}
          title="Click to change speed"
        >
          {speed}×
        </button>
      </div>

      <div className="timeline-labels">
        <span>{frames[0]?.label}</span>
        <span>{frames[Math.floor(frames.length / 2)]?.label}</span>
        <span>{frames[frames.length - 1]?.label}</span>
      </div>
    </div>
  );
}
