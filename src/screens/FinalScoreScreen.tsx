import { useMemo } from 'react';
import { PlayerAvatar } from '../components/PlayerAvatar';
import type { EnrolledPlayer, ScoreMap } from '../domain/game/types';

type Props = {
  players: EnrolledPlayer[];
  scores: ScoreMap;
  onPlayAgain: () => void;
  onReturn: () => void;
};

function rankLabel(index: number) {
  if (index === 0) return '1st';
  if (index === 1) return '2nd';
  if (index === 2) return '3rd';
  return `${index + 1}th`;
}

export function FinalScoreScreen({ players, scores, onPlayAgain, onReturn }: Props) {
  const ranked = useMemo(
    () => [...players].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0)),
    [players, scores],
  );
  return (
    <section className="final-screen">
      <h1>Final Score</h1>
      <div className="score-list">
        {ranked.map((player, index) => (
          <div className="score-row" key={player.id}>
            <span className="rank-label">{rankLabel(index)}</span>
            <PlayerAvatar player={player} size={76} />
            <strong>{scores[player.id] ?? 0}</strong>
          </div>
        ))}
      </div>
      <div className="bottom-actions">
        <button type="button" className="primary-action" onClick={onPlayAgain}>Play Again</button>
        <button type="button" className="text-action" onClick={onReturn}>Return</button>
      </div>
    </section>
  );
}
