import { useCallback, useEffect, useRef, useState } from 'react';
import { ScoreBubble } from '../components/ScoreBubble';
import { captureVideoFrame, useUserMedia } from '../camera/useUserMedia';
import { useCountdownAudio } from '../audio/useCountdownAudio';
import { useSpokenPrompt } from '../audio/useSpokenPrompt';
import { detectAndRecognize } from '../faceapi/faceApi';
import { useLiveFaceCount } from '../faceapi/useLiveFaceCount';
import { resolveExactFacesRound, type ExactFacesResult } from '../domain/game/exactFaces';
import type { EnrolledPlayer, ScoreMap } from '../domain/game/types';

type Phase = 'guide' | 'countdown' | 'lockIn' | 'reveal';

const GUIDE_MS = 2000;
const COUNTDOWN_SECONDS = 5;
const COUNTDOWN_MS = COUNTDOWN_SECONDS * 1000;
const REVEAL_MS = 4000;
const FULL_SCREEN_ZONE = [
  { optionId: 'A' as const, rect: { x: 0, y: 0, width: 1, height: 1 } },
];

type Props = {
  targetFaceCount: number;
  players: EnrolledPlayer[];
  currentScores: ScoreMap;
  onComplete: (next: ScoreMap) => void;
  onClose: () => void;
};

export function ExactFacesRoundScreen({
  targetFaceCount,
  players,
  currentScores,
  onComplete,
  onClose,
}: Props) {
  const camera = useUserMedia('front');
  const { videoRef, ready, facing, flip, ensureReady } = camera;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lockInPending = useRef(false);
  const completionSent = useRef(false);
  const [phase, setPhase] = useState<Phase>('guide');
  const [secondsRemaining, setSecondsRemaining] = useState(COUNTDOWN_SECONDS);
  const [remainingMs, setRemainingMs] = useState(COUNTDOWN_MS);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [result, setResult] = useState<ExactFacesResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { faceCount: liveFaceCount } = useLiveFaceCount(videoRef, phase === 'countdown');

  useCountdownAudio(phase === 'countdown', secondsRemaining);
  useSpokenPrompt(phase === 'guide', `Show exactly ${targetFaceCount} faces`);

  const runLockIn = useCallback(async () => {
    if (lockInPending.current) return;
    lockInPending.current = true;
    setPhase('lockIn');
    setError(null);
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const isReady = await ensureReady();
      if (!isReady || !video || !canvas || video.videoWidth === 0) {
        throw new Error('Camera is not ready. Check permission and try again.');
      }
      captureVideoFrame(video, canvas, facing === 'front');
      const { detections, recognitions } = await detectAndRecognize(canvas, players, FULL_SCREEN_ZONE);
      const computed = resolveExactFacesRound(
        currentScores,
        targetFaceCount,
        detections,
        recognitions,
      );
      setResult(computed);
      setNextScoresSafe(computed.nextScores);
      setSnapshotUrl(canvas.toDataURL('image/jpeg', 0.85));
      setPhase('reveal');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Face recognition failed.');
      setSecondsRemaining(COUNTDOWN_SECONDS);
      setRemainingMs(COUNTDOWN_MS);
      setPhase('countdown');
    } finally {
      lockInPending.current = false;
    }
  }, [currentScores, ensureReady, facing, players, targetFaceCount, videoRef]);

  const [nextScores, setNextScoresSafe] = useState<ScoreMap>(currentScores);

  useEffect(() => {
    if (phase !== 'guide') return;
    const timer = setTimeout(() => {
      setPhase('countdown');
    }, GUIDE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'countdown') return;
    const startedAt = Date.now();
    setSecondsRemaining(COUNTDOWN_SECONDS);
    setRemainingMs(COUNTDOWN_MS);
    const tick = setInterval(() => {
      const remaining = Math.max(0, COUNTDOWN_MS - (Date.now() - startedAt));
      setRemainingMs(remaining);
      setSecondsRemaining(Math.ceil(remaining / 1000));
    }, 200);
    const finish = setTimeout(() => {
      clearInterval(tick);
      void runLockIn();
    }, COUNTDOWN_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(finish);
    };
  }, [phase, runLockIn]);

  useEffect(() => {
    if (phase !== 'reveal') return;
    if (completionSent.current) return;
    const timer = setTimeout(() => {
      completionSent.current = true;
      onComplete(nextScores);
    }, REVEAL_MS);
    return () => clearTimeout(timer);
  }, [phase, nextScores, onComplete]);

  if (phase === 'guide') {
    return (
      <section className="exact-faces-guide">
        <button type="button" className="icon-button guide-close" aria-label="Close" onClick={onClose}>✕</button>
        <div className="target-badge">{targetFaceCount}</div>
        <h1>Show exactly {targetFaceCount} {targetFaceCount === 1 ? 'face' : 'faces'}</h1>
      </section>
    );
  }

  const showCamera = phase === 'countdown' || phase === 'lockIn';
  const progressPct = (remainingMs / COUNTDOWN_MS) * 100;
  const showCountdownNumber = phase === 'countdown' && secondsRemaining <= 3 && secondsRemaining > 0;
  const faceWord = liveFaceCount === 1 ? 'face' : 'faces';

  return (
    <section className="camera-screen">
      {phase === 'reveal' && snapshotUrl ? (
        <img src={snapshotUrl} alt="" className="camera-video" />
      ) : showCamera ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={facing === 'front' ? 'camera-video mirrored' : 'camera-video'}
        />
      ) : null}
      {!ready && showCamera ? <div className="camera-fallback">Camera preview</div> : null}
      <canvas ref={canvasRef} hidden />

      {showCamera ? (
        <header className="top-bar quiz-top">
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>✕</button>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${progressPct}%` }} /></div>
          <button
            type="button"
            className="flip-button"
            onClick={flip}
            disabled={phase !== 'countdown'}
          >
            Flip
          </button>
        </header>
      ) : null}

      {showCamera ? (
        <section className="exact-faces-content">
          <h1 className="target-text">Show exactly {targetFaceCount}</h1>
          <p className="live-count-text">Live: {liveFaceCount} {faceWord}</p>
        </section>
      ) : null}

      {phase === 'reveal' && result ? (
        <>
          <div className="reveal-shade" />
          <div className={`status-banner ${result.isCorrectCount ? 'correct' : 'wrong'}`}>
            {result.isCorrectCount
              ? `Correct · ${result.detectedFaceCount} / ${targetFaceCount}`
              : `Wrong · ${result.detectedFaceCount} / ${targetFaceCount}`}
          </div>
          {result.bubbles.map((bubble, index) => (
            <ScoreBubble
              key={`${bubble.label}-${index}`}
              bubble={bubble}
              displayName={players.find((p) => p.id === bubble.playerId)?.displayName}
            />
          ))}
        </>
      ) : null}

      {showCountdownNumber ? (
        <div className="countdown-overlay">{secondsRemaining}</div>
      ) : null}

      {phase === 'lockIn' ? (
        <div className="lock-in-overlay">Locking in…</div>
      ) : null}

      {error ? (
        <div className="error-card-overlay">{error}</div>
      ) : null}
    </section>
  );
}
