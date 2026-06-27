import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraState = {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  ready: boolean;
  error: string | null;
  facing: 'front' | 'back';
  flip: () => void;
  ensureReady: () => Promise<boolean>;
};

export function useUserMedia(initialFacing: 'front' | 'back' = 'front'): CameraState {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facing, setFacing] = useState<'front' | 'back'>(initialFacing);

  const isVideoReady = useCallback(() => {
    const video = videoRef.current;
    return Boolean(video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0);
  }, []);

  const waitForVideoReady = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return false;
    if (isVideoReady()) return true;

    return new Promise<boolean>((resolve) => {
      let settled = false;
      let timeout: number | undefined;
      const cleanup = () => {
        video.removeEventListener('loadedmetadata', onReady);
        video.removeEventListener('canplay', onReady);
        video.removeEventListener('playing', onReady);
        video.removeEventListener('error', onError);
        if (timeout !== undefined) window.clearTimeout(timeout);
      };
      const finish = (ready: boolean) => {
        if (settled) return;
        settled = true;
        cleanup();
        setReady(ready);
        resolve(ready);
      };
      const onReady = () => {
        if (isVideoReady()) finish(true);
      };
      const onError = () => finish(false);
      video.addEventListener('loadedmetadata', onReady);
      video.addEventListener('canplay', onReady);
      video.addEventListener('playing', onReady);
      video.addEventListener('error', onError);
      timeout = window.setTimeout(() => finish(isVideoReady()), 3000);
      void video.play().then(onReady, onError);
    });
  }, [isVideoReady]);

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
      await waitForVideoReady();
    } catch {
      setError('Camera is not ready. Check permission and try again.');
    }
  }, [stop, waitForVideoReady]);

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

  return { videoRef, ready, error, facing, flip, ensureReady: waitForVideoReady };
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
