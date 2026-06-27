import { PlayerAvatar } from '../components/PlayerAvatar';
import type { EnrolledPlayer } from '../domain/game/types';

type Props = {
  players: EnrolledPlayer[];
  onStart: () => void;
  onRetake: () => void;
  onAddMore: () => void;
};

export function PlayerLobbyScreen({ players, onStart, onRetake, onAddMore }: Props) {
  return (
    <section className="lobby-screen">
      <h1>ALL Players<br />here?</h1>
      <div className="avatar-grid">
        {players.map((player) => (
          <div className="avatar-card" key={player.id}>
            <PlayerAvatar player={player} />
            <strong>{player.displayName}</strong>
          </div>
        ))}
        <button type="button" className="add-player" aria-label="Add player" onClick={onAddMore}>+</button>
      </div>
      <div className="bottom-actions">
        <button type="button" className="primary-action" onClick={onStart}>Start</button>
        <button type="button" className="text-action" onClick={onRetake}>Retake</button>
      </div>
    </section>
  );
}
