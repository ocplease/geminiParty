import type { LockInRecognition, OptionId, ScoreMap } from './types.js';

const CORRECT_ANSWER_POINTS = 100;

export function applyScore(
  currentScores: ScoreMap,
  correctOptionId: OptionId,
  recognitions: LockInRecognition[],
): ScoreMap {
  const next = { ...currentScores };
  const scored = new Set<string>();
  for (const r of recognitions) {
    if (
      r.reason !== 'matched'
      || r.optionId !== correctOptionId
      || !r.playerId
      || scored.has(r.playerId)
    ) {
      continue;
    }
    next[r.playerId] = (next[r.playerId] ?? 0) + CORRECT_ANSWER_POINTS;
    scored.add(r.playerId);
  }
  return next;
}
