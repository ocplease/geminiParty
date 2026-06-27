import { useRef, useState } from 'react';
import { captureVideoFrame, useUserMedia } from '../camera/useUserMedia';
import { detectEnrollmentCandidates } from '../faceapi/faceApi';
import type { EnrolledPlayer } from '../domain/game/types';

type Props = {
  onPlayersDetected: (players: EnrolledPlayer[]) => void;
  onClose: () => void;
};

const MIN_PLAYERS = 1;
const MAX_PLAYERS = 8;

export function RegistrationScreen({ onPlayersDetected, onClose }: Props) {
  const camera = useUserMedia('front');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCapture() {
    if (isProcessing) return;
    const video = camera.videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    setIsProcessing(true);
    setError(null);
    try {
      captureVideoFrame(video, canvas, camera.facing === 'front');
      const candidates = await detectEnrollmentCandidates(canvas);
      if (candidates.length < MIN_PLAYERS) {
        setError('No faces detected. Try again with everyone in frame.');
        setIsProcessing(false);
        return;
      }
      const limited = candidates.slice(0, MAX_PLAYERS);
      const players: EnrolledPlayer[] = limited.map((c, index) => ({
        id: `player-${index + 1}`,
        displayName: `Player ${index + 1}`,
        descriptor: c.descriptor,
        cropUrl: c.cropUrl,
      }));
      onPlayersDetected(players);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Face detection failed.');
      setIsProcessing(false);
    }
  }

  return (
    <section className="camera-screen">
      <video
        ref={camera.videoRef}
        autoPlay
        muted
        playsInline
        className={camera.facing === 'front' ? 'camera-video mirrored' : 'camera-video'}
      />
      {!camera.ready ? <div className="camera-fallback">Camera preview</div> : null}
      <canvas ref={canvasRef} hidden />

      <header className="top-bar">
        <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>✕</button>
        <button type="button" className="flip-button" onClick={camera.flip}>Flip</button>
      </header>

      <h1 className="registration-title">Take Photo with<br />All players in it</h1>

      <div className="registration-bottom">
        {error ? <p className="error-card">{error}</p> : null}
        {camera.error ? <p className="error-card">{camera.error}</p> : null}
        <button
          type="button"
          className={isProcessing ? 'shutter disabled' : 'shutter'}
          disabled={isProcessing || !camera.ready}
          onClick={handleCapture}
          aria-label="Take group photo"
        >
          <span>Take Photo</span>
        </button>
      </div>

      {isProcessing ? (
        <div className="processing-overlay" aria-label="Detecting players">
          <div className="processing-balls">
            <span /><span /><span />
          </div>
          <p>Detecting faces…</p>
        </div>
      ) : null}
    </section>
  );
}
