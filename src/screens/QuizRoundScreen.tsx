import { useCallback, useEffect, useRef, useState } from 'react';
import { ScoreBubble } from '../components/ScoreBubble';
import { captureVideoFrame, useUserMedia } from '../camera/useUserMedia';
import { useCountdownAudio } from '../audio/useCountdownAudio';
import { useSpokenPrompt } from '../audio/useSpokenPrompt';
import { detectAndRecognize } from '../faceapi/faceApi';
import { useLiveFaceCount } from '../faceapi/useLiveFaceCount';
import { applyLockIn, quizRevealBubbles } from '../domain/game/lockIn';
import { countFacesByOption, TWO_OPTION_ZONES } from '../domain/game/zoneMapper';
import type {
  EnrolledPlayer,
  LockInRecognition,
  Question,
  ScoreBubble as ScoreBubbleData,
  ScoreMap,
} from '../domain/game/types';

type Phase = 'countdown' | 'lockIn' | 'reveal';

const ROUND_SECONDS = 8;
const ROUND_MS = ROUND_SECONDS * 1000;
const REVEAL_MS = 2000;

type Props = {
  question: Question;
  players: EnrolledPlayer[];
  currentScores: ScoreMap;
  onComplete: (next: ScoreMap) => void;
  onClose: () => void;
};

export function QuizRoundScreen({ question, players, currentScores, onComplete, onClose }: Props) {
  const camera = useUserMedia('front');
  const { videoRef, ready, facing, flip, ensureReady } = camera;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lockInPending = useRef(false);
  const completionSent = useRef(false);
  const [phase, setPhase] = useState<Phase>('countdown');
  const [secondsRemaining, setSecondsRemaining] = useState(ROUND_SECONDS);
  const [remainingMs, setRemainingMs] = useState(ROUND_MS);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState<ScoreBubbleData[]>([]);
  const [nextScores, setNextScores] = useState<ScoreMap>(currentScores);
  const [error, setError] = useState<string | null>(null);

  const { faceBoxes } = useLiveFaceCount(videoRef, phase === 'countdown');
  const faceCounts = countFacesByOption(faceBoxes, TWO_OPTION_ZONES);

  useCountdownAudio(phase === 'countdown', secondsRemaining);
  useSpokenPrompt(phase === 'countdown', question.prompt);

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
      const { recognitions } = await detectAndRecognize(canvas, players, TWO_OPTION_ZONES);
      const computed = applyLockIn(currentScores, question.correctOptionId, recognitions);
      const bubbleRecognitions: LockInRecognition[] = quizRevealBubbles(
        currentScores,
        computed,
        question.correctOptionId,
        recognitions,
      );
      const bubbleData: ScoreBubbleData[] = bubbleRecognitions.map((r) => ({
        faceBox: r.faceBox,
        label: '+100',
        playerId: r.playerId,
      }));
      setBubbles(bubbleData);
      setNextScores(computed);
      setSnapshotUrl(canvas.toDataURL('image/jpeg', 0.85));
      setPhase('reveal');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Face recognition failed.');
      setSecondsRemaining(ROUND_SECONDS);
      setRemainingMs(ROUND_MS);
      setPhase('countdown');
    } finally {
      lockInPending.current = false;
    }
  }, [currentScores, ensureReady, facing, players, question.correctOptionId, videoRef]);

  useEffect(() => {
    if (phase !== 'countdown') return;
    const startedAt = Date.now();
    setSecondsRemaining(ROUND_SECONDS);
    setRemainingMs(ROUND_MS);
    const tick = setInterval(() => {
      const remaining = Math.max(0, ROUND_MS - (Date.now() - startedAt));
      setRemainingMs(remaining);
      setSecondsRemaining(Math.ceil(remaining / 1000));
    }, 200);
    const finish = setTimeout(() => {
      clearInterval(tick);
      void runLockIn();
    }, ROUND_MS);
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

  const progressPct = (remainingMs / ROUND_MS) * 100;
  const showCountdownNumber = phase === 'countdown' && secondsRemaining <= 3 && secondsRemaining > 0;

  return (
    <section className="camera-screen">
      {phase === 'reveal' && snapshotUrl ? (
        <img src={snapshotUrl} alt="" className="camera-video" />
      ) : (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={facing === 'front' ? 'camera-video mirrored' : 'camera-video'}
        />
      )}
      {!ready && phase !== 'reveal' ? <div className="camera-fallback">Camera preview</div> : null}
      <canvas ref={canvasRef} hidden />

      {phase !== 'reveal' ? <div className="answer-divider" /> : null}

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

      <section className="quiz-content">
        <h1 className="question-text">{question.prompt}</h1>
        <div className="option-grid">
          {question.options.map((option) => {
            const isA = option.id === 'A';
            const isCorrect = option.id === question.correctOptionId;
            const faceCount = faceCounts[option.id];
            const revealHighlight = phase === 'reveal' && isCorrect;
            const cardClass = revealHighlight
              ? 'option-card correct'
              : phase === 'reveal'
                ? 'option-card dimmed'
                : 'option-card';
            const faceLabel = `${faceCount} ${faceCount === 1 ? 'face' : 'faces'}`;
            return (
              <article
                key={option.id}
                className={cardClass}
                data-testid={revealHighlight ? 'quiz-correct-answer-card' : undefined}
              >
                <div className="option-card-header">
                  <span className={`option-badge ${isA ? 'purple' : 'blue'}`}>{option.id}</span>
                  <strong>{option.label}</strong>
                </div>
                {option.imageUri ? (
                  <img src={option.imageUri} alt="" className="option-card-image" />
                ) : null}
                <div className={`face-count-badge ${isA ? 'purple' : 'blue'}`}>{faceLabel}</div>
              </article>
            );
          })}
        </div>
      </section>

      {phase === 'reveal' && snapshotUrl
        ? bubbles.map((bubble, index) => (
            <ScoreBubble
              key={`${bubble.playerId ?? 'unknown'}-${index}`}
              bubble={bubble}
              displayName={players.find((p) => p.id === bubble.playerId)?.displayName}
            />
          ))
        : null}

      {showCountdownNumber ? (
        <div className="countdown-overlay">{secondsRemaining}</div>
      ) : null}

      {phase === 'lockIn' ? (
        <div className="lock-in-overlay">Scoring…</div>
      ) : null}

      {error ? (
        <div className="error-card-overlay">{error}</div>
      ) : null}
    </section>
  );
}
