import { useEffect, useMemo, useRef, useState } from 'react';
import { analyzeSnapshot, generateQuestions } from './api';
import './App.css';
import { FALLBACK_QUESTIONS } from './domain/game/questions';
import { applyLockIn } from './domain/game/scoreEngine';
import type { LockInRecognition, OptionId, Question, ScoreMap } from './domain/game/types';

type Phase = 'registration' | 'lobby' | 'quiz' | 'final';

type Player = {
  id: string;
  name: string;
  avatarUri: string | null;
};

const zones = [
  { optionId: 'A' as const, label: 'Left' },
  { optionId: 'B' as const, label: 'Right' },
];

function makePlayers(count: number, snapshot: string | null): Player[] {
  return Array.from({ length: Math.max(1, Math.min(count, 6)) }, (_unused, index) => ({
    id: `player-${index + 1}`,
    name: `Player ${index + 1}`,
    avatarUri: snapshot,
  }));
}

function speak(text: string) {
  if (!('speechSynthesis' in window)) {
    return;
  }
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [phase, setPhase] = useState<Phase>('registration');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [visionHint, setVisionHint] = useState('Manual controls are ready.');
  const [players, setPlayers] = useState<Player[]>([]);
  const [questions, setQuestions] = useState<Question[]>(FALLBACK_QUESTIONS);
  const [questionStatus, setQuestionStatus] = useState('Fallback questions loaded.');
  const [roundIndex, setRoundIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionId>>({});
  const [scores, setScores] = useState<ScoreMap>({});

  const question = questions[roundIndex] ?? FALLBACK_QUESTIONS[0];
  const rankedPlayers = useMemo(() => (
    [...players].sort((left, right) => (scores[right.id] ?? 0) - (scores[left.id] ?? 0))
  ), [players, scores]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (phase === 'quiz') {
      speak(question.prompt);
    }
  }, [phase, question.prompt]);

  async function startCamera() {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraReady(true);
    } catch {
      setCameraError('Camera permission failed. You can still use manual demo controls.');
    }
  }

  function captureFrame() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  }

  async function capturePlayers() {
    const nextSnapshot = captureFrame();
    setSnapshot(nextSnapshot);
    const analysis = nextSnapshot
      ? await analyzeSnapshot(nextSnapshot)
      : { faceCount: 2, qualityHint: 'Using two demo players.' };
    const count = analysis.faceCount > 0 ? analysis.faceCount : 2;
    const nextPlayers = makePlayers(count, nextSnapshot);
    setPlayers(nextPlayers);
    setScores(Object.fromEntries(nextPlayers.map((player) => [player.id, 0])));
    setVisionHint(analysis.qualityHint);
    setPhase('lobby');
  }

  async function loadGeminiQuestions() {
    setQuestionStatus('Generating with Gemini...');
    const nextQuestions = await generateQuestions('fast party trivia for a group camera game');
    setQuestions(nextQuestions);
    setRoundIndex(0);
    setQuestionStatus('Gemini questions ready.');
  }

  function startGame() {
    setAnswers(Object.fromEntries(players.map((player, index) => [player.id, index % 2 === 0 ? 'A' : 'B'])));
    setRoundIndex(0);
    setPhase('quiz');
  }

  function lockInRound() {
    const frame = captureFrame();
    if (frame) {
      setSnapshot(frame);
    }
    const recognitions: LockInRecognition[] = players.map((player, index) => ({
      playerId: player.id,
      optionId: answers[player.id] ?? (index % 2 === 0 ? 'A' : 'B'),
      similarity: 1,
      faceBox: { x: index % 2 === 0 ? 0.18 : 0.68, y: 0.42, width: 0.12, height: 0.12 },
      reason: 'matched',
    }));
    setScores((current) => applyLockIn(current, question.correctOptionId, recognitions));

    if (roundIndex >= questions.length - 1) {
      setPhase('final');
      return;
    }
    setRoundIndex((current) => current + 1);
  }

  function resetSession() {
    setPhase('registration');
    setPlayers([]);
    setScores({});
    setAnswers({});
    setRoundIndex(0);
    setVisionHint('Manual controls are ready.');
  }

  return (
    <main className="app-shell">
      <section className="camera-stage" aria-label="Camera stage">
        <video ref={videoRef} autoPlay muted playsInline className="camera-video" />
        {!cameraReady ? <div className="camera-placeholder">Camera preview</div> : null}
        <div className="zone zone-a">A</div>
        <div className="zone zone-b">B</div>
        <canvas ref={canvasRef} hidden />
      </section>

      <section className="control-panel">
        {phase === 'registration' ? (
          <>
            <p className="eyebrow">Google Cloud Run + Gemini API</p>
            <h1>GeminiParty</h1>
            <p className="status">{questionStatus}</p>
            <div className="button-row">
              <button type="button" onClick={startCamera}>Start camera</button>
              <button type="button" className="secondary" onClick={loadGeminiQuestions}>
                Generate Gemini questions
              </button>
            </div>
            <button type="button" className="primary" onClick={capturePlayers}>
              Capture players
            </button>
            {cameraError ? <p className="error">{cameraError}</p> : null}
          </>
        ) : null}

        {phase === 'lobby' ? (
          <>
            <p className="eyebrow">Lobby</p>
            <h1>{players.length} players ready</h1>
            <p className="status">{visionHint}</p>
            <div className="player-grid">
              {players.map((player) => (
                <div className="player-card" key={player.id}>
                  {player.avatarUri ? <img src={player.avatarUri} alt="" /> : <span>{player.name.slice(-1)}</span>}
                  <strong>{player.name}</strong>
                </div>
              ))}
            </div>
            <div className="button-row">
              <button type="button" className="primary" onClick={startGame}>Start game</button>
              <button type="button" className="secondary" onClick={resetSession}>Retake</button>
            </div>
          </>
        ) : null}

        {phase === 'quiz' ? (
          <>
            <p className="eyebrow">Round {roundIndex + 1} of {questions.length}</p>
            <h1>{question.prompt}</h1>
            <div className="options">
              {question.options.map((option) => (
                <div className={option.id === question.correctOptionId ? 'option correct' : 'option'} key={option.id}>
                  <span>{option.id}</span>
                  <strong>{option.label}</strong>
                </div>
              ))}
            </div>
            <div className="answer-grid">
              {players.map((player) => (
                <div className="answer-row" key={player.id}>
                  <strong>{player.name}</strong>
                  <div>
                    {zones.map((zone) => (
                      <button
                        type="button"
                        className={answers[player.id] === zone.optionId ? 'selected' : 'secondary'}
                        key={zone.optionId}
                        onClick={() => setAnswers((current) => ({ ...current, [player.id]: zone.optionId }))}
                      >
                        {zone.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="primary" onClick={lockInRound}>Lock in</button>
          </>
        ) : null}

        {phase === 'final' ? (
          <>
            <p className="eyebrow">Final score</p>
            <h1>Winners</h1>
            <div className="scoreboard">
              {rankedPlayers.map((player, index) => (
                <div className="score-row" key={player.id}>
                  <span>{index + 1}</span>
                  <strong>{player.name}</strong>
                  <b>{scores[player.id] ?? 0}</b>
                </div>
              ))}
            </div>
            <button type="button" className="primary" onClick={resetSession}>New game</button>
          </>
        ) : null}

        {snapshot ? <img className="snapshot" src={snapshot} alt="Latest captured frame" /> : null}
      </section>
    </main>
  );
}
