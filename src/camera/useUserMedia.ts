import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraState = {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  ready: boolean;
  error: string | null;
  facing: 'front' | 'back';
  flip: () => void;
};

export function useUserMedia(initialFacing: 'front' | 'back' = 'front'): CameraState {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facing, setFacing] = useState<'front' | 'back'>(initialFacing);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async (nextFacing: 'front' | 'back') => {
    setError(null);
    setReady(false);
    stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing === 'front' ? 'user' : 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setReady(true);
    } catch {
      setError('Camera is not ready. Check permission and try again.');
    }
  }, [stop]);

  useEffect(() => {
    void start(facing);
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flip = useCallback(() => {
    setFacing((current) => {
      const next = current === 'front' ? 'back' : 'front';
      void start(next);
      return next;
    });
  }, [start]);

  return { videoRef, ready, error, facing, flip };
}

export function captureVideoFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  mirror: boolean,
): HTMLCanvasElement {
  if (video.videoWidth === 0 || video.videoHeight === 0) {
    return canvas;
  }
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.save();
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.restore();
  return canvas;
}
