import type { EnrolledPlayer } from '../domain/game/types';

type Props = {
  player: Pick<EnrolledPlayer, 'displayName' | 'cropUrl'>;
  size?: number;
};

export function PlayerAvatar({ player, size = 96 }: Props) {
  const initial = player.displayName.trim().slice(0, 1).toUpperCase() || '?';
  if (!player.cropUrl) {
    return (
      <div className="avatar-fallback" style={{ width: size, height: size, fontSize: size * 0.4 }}>
        {initial}
      </div>
    );
  }
  return (
    <img
      src={player.cropUrl}
      alt={player.displayName}
      className="avatar-image"
      style={{ width: size, height: size }}
    />
  );
}
