// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import App from './App';

vi.mock('./faceapi/useFaceApiReady', () => ({
  useFaceApiReady: () => ({ loaded: true, error: null }),
}));

vi.mock('./domain/game/sessionPlaylist', () => ({
  createSessionPlaylist: () => [
    { type: 'quiz', questionId: 'world-cup-2026-host-countries' },
    { type: 'quiz', questionId: 'world-cup-2026-team-count' },
    { type: 'exactFaces', roundId: 'exact-faces-1', targetFaceCount: 1 },
    { type: 'exactFaces', roundId: 'exact-faces-2', targetFaceCount: 2 },
  ],
}));

vi.mock('./screens/RegistrationScreen', () => ({
  RegistrationScreen: ({ onPlayersDetected }: { onPlayersDetected: (players: unknown[]) => void }) => (
    <button
      type="button"
      onClick={() => onPlayersDetected([
        { id: 'player-1', displayName: 'Player 1', descriptor: new Float32Array(), cropUrl: '' },
      ])}
    >
      Register
    </button>
  ),
}));

vi.mock('./screens/PlayerLobbyScreen', () => ({
  PlayerLobbyScreen: ({ onStart }: { onStart: () => void }) => (
    <button type="button" onClick={onStart}>Start</button>
  ),
}));

vi.mock('./screens/QuizRoundScreen', () => ({
  QuizRoundScreen: ({
    question,
    onComplete,
  }: {
    question: { id: string };
    onComplete: (scores: Record<string, number>) => void;
  }) => {
    const [mountedQuestionId] = useState(question.id);
    return (
      <section>
        <p>mounted:{mountedQuestionId}</p>
        <p>current:{question.id}</p>
        <button type="button" onClick={() => onComplete({ 'player-1': 100 })}>Complete round</button>
      </section>
    );
  },
}));

vi.mock('./screens/ExactFacesRoundScreen', () => ({
  ExactFacesRoundScreen: ({
    targetFaceCount,
    onComplete,
  }: {
    targetFaceCount: number;
    onComplete: (scores: Record<string, number>) => void;
  }) => {
    const [mountedTarget] = useState(targetFaceCount);
    return (
      <section>
        <p>exact-mounted:{mountedTarget}</p>
        <p>exact-current:{targetFaceCount}</p>
        <button type="button" onClick={() => onComplete({ 'player-1': 200 })}>Complete exact round</button>
      </section>
    );
  },
}));

vi.mock('./screens/FinalScoreScreen', () => ({
  FinalScoreScreen: () => <div>Final Score</div>,
}));

afterEach(() => cleanup());

describe('App round lifecycle', () => {
  it('remounts quiz screen when advancing to the next quiz round', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(screen.getByText('mounted:world-cup-2026-host-countries')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Complete round' }));

    expect(screen.getByText('current:world-cup-2026-team-count')).toBeInTheDocument();
    expect(screen.getByText('mounted:world-cup-2026-team-count')).toBeInTheDocument();
  });

  it('remounts exact-faces screen when advancing to the next exact-faces round', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete round' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete round' }));

    expect(screen.getByText('exact-mounted:1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Complete exact round' }));

    expect(screen.getByText('exact-current:2')).toBeInTheDocument();
    expect(screen.getByText('exact-mounted:2')).toBeInTheDocument();
  });
});
