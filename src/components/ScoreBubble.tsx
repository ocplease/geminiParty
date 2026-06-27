import { BUBBLE_HEIGHT, BUBBLE_WIDTH } from '../domain/game/revealOverlay';
import type { ScoreBubble as ScoreBubbleData } from '../domain/game/types';

type Props = {
  bubble: ScoreBubbleData;
  displayName?: string;
};

export function ScoreBubble({ bubble, displayName }: Props) {
  const positive = bubble.label === '+100';
  const ariaLabel = positive && displayName ? `+100 ${displayName}` : bubble.label;
  const flipBelow = bubble.faceBox.y < 0.12;
  const centerX = bubble.faceBox.x + bubble.faceBox.width / 2;
  const topPct = flipBelow
    ? bubble.faceBox.y + bubble.faceBox.height + 0.02
    : bubble.faceBox.y;
  const transform = flipBelow
    ? 'translate(-50%, 0)'
    : 'translate(-50%, calc(-100% - 10px))';
  return (
    <div
      className={`score-bubble ${positive ? 'score-bubble-positive' : 'score-bubble-zero'}`}
      style={{
        left: `${centerX * 100}%`,
        top: `${topPct * 100}%`,
        transform,
        width: BUBBLE_WIDTH,
        height: BUBBLE_HEIGHT,
      }}
      aria-label={ariaLabel}
    >
      {bubble.label}
    </div>
  );
}
