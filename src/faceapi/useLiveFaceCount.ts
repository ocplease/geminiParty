import { useEffect, useRef, useState } from 'react';
import type { FaceBox } from '../domain/game/types';
import { detectFacesLive } from './faceApi';

export type LiveFaceState = {
  faceBoxes: FaceBox[];
  faceCount: number;
};

export function useLiveFaceCount(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  active: boolean,
): LiveFaceState {
  const [faceBoxes, setFaceBoxes] = useState<FaceBox[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      setFaceBoxes([]);
      return;
    }
    let cancelled = false;
    let pending = false;

    const loop = async () => {
      if (cancelled) return;
      if (pending) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      pending = true;
      try {
        const video = videoRef.current;
        if (video && video.readyState >= 2) {
          const boxes = await detectFacesLive(video);
          if (!cancelled) setFaceBoxes(boxes);
        }
      } catch {
        // ignore transient detection errors
      } finally {
        pending = false;
      }
      if (!cancelled) rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      cancelled = true;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [active, videoRef]);

  return { faceBoxes, faceCount: faceBoxes.length };
}
