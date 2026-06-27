import { describe, expect, it } from 'vitest';
import { applyLockIn, quizRevealBubbles } from './lockIn';
import type { LockInRecognition } from './types';

const rec = (
  playerId: string | null,
  optionId: 'A' | 'B' | null,
  similarity: number,
  reason: LockInRecognition['reason'] = 'matched',
  x = 0.1,
): LockInRecognition => ({
  playerId,
  optionId,
  similarity,
  faceBox: { x, y: 0.1, width: 0.2, height: 0.2 },
  reason,
});

describe('applyLockIn', () => {
  it('scores recognized players once from lock-in recognitions', () => {
    const next = applyLockIn(
      { p1: 0, p2: 0 },
      'A',
      [
        rec('p1', 'A', 0.95),
        rec('p1', 'A', 0.9, 'duplicate_player'),
        rec('p2', 'B', 0.95),
      ],
    );
    expect(next).toEqual({ p1: 100, p2: 0 });
  });

  it('does not score a recognized player outside the active session', () => {
    const next = applyLockIn(
      { p1: 0 },
      'A',
      [rec('unknown', 'A', 0.99)],
    );
    expect(next).toEqual({ p1: 0 });
  });

  it('picks the highest-similarity recognition when a player has multiple', () => {
    const next = applyLockIn(
      { p1: 0 },
      'A',
      [rec('p1', 'A', 0.7), rec('p1', 'A', 0.95), rec('p1', 'A', 0.6)],
    );
    expect(next).toEqual({ p1: 100 });
  });
});

describe('quizRevealBubbles', () => {
  it('returns bubbles only for players who actually scored', () => {
    const current = { p1: 0, p2: 0 };
    const next = { p1: 100, p2: 0 };
    const bubbles = quizRevealBubbles(current, next, 'A', [
      rec('p1', 'A', 0.9),
      rec('p2', 'B', 0.9),
    ]);
    expect(bubbles).toHaveLength(1);
    expect(bubbles[0]?.playerId).toBe('p1');
  });

  it('returns an empty list when no player scored', () => {
    const bubbles = quizRevealBubbles({ p1: 0 }, { p1: 0 }, 'A', [
      rec('p1', 'B', 0.9),
    ]);
    expect(bubbles).toEqual([]);
  });
});
