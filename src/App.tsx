import { useEffect, useMemo, useState } from 'react';
import './App.css';
import { useFaceApiReady } from './faceapi/useFaceApiReady';
import { createSessionPlaylist } from './domain/game/sessionPlaylist';
import { QUESTIONS, getQuestionById } from './domain/game/questions';
import type { EnrolledPlayer, GameRound, ScoreMap } from './domain/game/types';
import { RegistrationScreen } from './screens/RegistrationScreen';
import { PlayerLobbyScreen } from './screens/PlayerLobbyScreen';
import { QuizRoundScreen } from './screens/QuizRoundScreen';
import { ExactFacesRoundScreen } from './screens/ExactFacesRoundScreen';
import { FinalScoreScreen } from './screens/FinalScoreScreen';

type Phase = 'loading' | 'registration' | 'lobby' | 'game' | 'finalScore';

export default function App() {
  const { loaded, error: modelError } = useFaceApiReady();
  const [phase, setPhase] = useState<Phase>('loading');
  const [players, setPlayers] = useState<EnrolledPlayer[]>([]);
  const [playlist, setPlaylist] = useState<GameRound[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [scores, setScores] = useState<ScoreMap>({});

  const currentRound = playlist[roundIndex];
  const currentQuestion = useMemo(() => {
    if (currentRound?.type !== 'quiz') return null;
    return getQuestionById(currentRound.questionId) ?? QUESTIONS[0];
  }, [currentRound]);

  useEffect(() => {
    if (phase === 'loading' && loaded) {
      setPhase('registration');
    }
  }, [phase, loaded]);

  if (phase === 'loading') {
    if (modelError) {
      return (
        <section className="loading-screen">
          <h1>Models failed to load</h1>
          <p className="error-card">{modelError}</p>
        </section>
      );
    }
    return (
      <section className="loading-screen">
        <div className="processing-balls"><span /><span /><span /></div>
        <p>Loading face recognition models…</p>
      </section>
    );
  }

  function handlePlayersDetected(next: EnrolledPlayer[]) {
    setPlayers(next);
    setScores(Object.fromEntries(next.map((p) => [p.id, 0])));
    setPhase('lobby');
  }

  function handleStartGame() {
    if (players.length === 0) {
      setPhase('registration');
      return;
    }
    const ids = QUESTIONS.map((q) => q.id);
    setPlaylist(createSessionPlaylist(ids, players.length));
    setRoundIndex(0);
    setScores(Object.fromEntries(players.map((p) => [p.id, 0])));
    setPhase('game');
  }

  function handleRoundComplete(next: ScoreMap) {
    setScores(next);
    if (roundIndex >= playlist.length - 1) {
      setPhase('finalScore');
      return;
    }
    setRoundIndex((i) => i + 1);
  }

  function handlePlayAgain() {
    const ids = QUESTIONS.map((q) => q.id);
    setPlaylist(createSessionPlaylist(ids, players.length));
    setRoundIndex(0);
    setScores(Object.fromEntries(players.map((p) => [p.id, 0])));
    setPhase('game');
  }

  function handleReturnToRegistration() {
    setPlayers([]);
    setScores({});
    setPlaylist([]);
    setRoundIndex(0);
    setPhase('registration');
  }

  if (phase === 'registration') {
    return (
      <RegistrationScreen
        onPlayersDetected={handlePlayersDetected}
        onClose={handleReturnToRegistration}
      />
    );
  }

  if (phase === 'lobby') {
    return (
      <PlayerLobbyScreen
        players={players}
        onStart={handleStartGame}
        onRetake={handleReturnToRegistration}
        onAddMore={handleReturnToRegistration}
      />
    );
  }

  if (phase === 'game' && currentRound) {
    if (currentRound.type === 'quiz' && currentQuestion) {
      return (
        <QuizRoundScreen
          key={currentRound.questionId}
          question={currentQuestion}
          players={players}
          currentScores={scores}
          onComplete={handleRoundComplete}
          onClose={handleReturnToRegistration}
        />
      );
    }
    if (currentRound.type === 'exactFaces') {
      return (
        <ExactFacesRoundScreen
          key={currentRound.roundId}
          targetFaceCount={currentRound.targetFaceCount}
          players={players}
          currentScores={scores}
          onComplete={handleRoundComplete}
          onClose={handleReturnToRegistration}
        />
      );
    }
  }

  if (phase === 'finalScore') {
    return (
      <FinalScoreScreen
        players={players}
        scores={scores}
        onPlayAgain={handlePlayAgain}
        onReturn={handleReturnToRegistration}
      />
    );
  }

  return (
    <section className="loading-screen">
      <p>Something went wrong. Reload to start over.</p>
    </section>
  );
}
