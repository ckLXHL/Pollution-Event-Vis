import { useState, useEffect, useRef, useCallback } from 'react';

const PRELOAD_AHEAD = 3; // number of frames to preload ahead

export function useFrameData(frames) {
  const [loadedData, setLoadedData] = useState({});
  // Use a ref for in-flight tracking to avoid stale closure issues
  const loadingRef = useRef({});
  const cacheRef = useRef({});

  const loadFrame = useCallback(async (frameIndex) => {
    if (!frames || frameIndex < 0 || frameIndex >= frames.length) return;
    const frame = frames[frameIndex];
    const key = frame.file;

    if (cacheRef.current[key] !== undefined) return;
    if (loadingRef.current[key]) return;

    loadingRef.current[key] = true;

    try {
      const res = await fetch(`/${key}`);
      if (!res.ok) throw new Error(`Failed to load ${key}: ${res.status}`);
      const data = await res.json();
      cacheRef.current[key] = data;
      setLoadedData(prev => ({ ...prev, [key]: data }));
    } catch (err) {
      console.error(`Error loading frame ${key}:`, err);
      cacheRef.current[key] = [];
      setLoadedData(prev => ({ ...prev, [key]: [] }));
    } finally {
      loadingRef.current[key] = false;
    }
  }, [frames]);

  const preloadAround = useCallback((currentIndex) => {
    if (!frames) return;
    for (let i = currentIndex; i <= Math.min(currentIndex + PRELOAD_AHEAD, frames.length - 1); i++) {
      loadFrame(i);
    }
  }, [frames, loadFrame]);

  // Initial preload
  useEffect(() => {
    if (frames && frames.length > 0) {
      preloadAround(0);
    }
  }, [frames, preloadAround]);

  const getFrameData = useCallback((frameIndex) => {
    if (!frames || frameIndex < 0 || frameIndex >= frames.length) return [];
    const key = frames[frameIndex].file;
    return cacheRef.current[key] ?? loadedData[key] ?? null;
  }, [frames, loadedData]);

  return { getFrameData, preloadAround };
}
