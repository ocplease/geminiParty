import { applyScore } from './scoreEngine';
import type { LockInRecognition, OptionId, ScoreMap } from './types';

export function applyLockIn(
  currentScores: ScoreMap,
  correctOptionId: OptionId,
  recognitions: LockInRecognition[],
): ScoreMap {
  const bestByPlayer = new Map<string, LockInRecognition>();
  for (const r of recognitions) {
    if (!r.playerId || r.reason !== 'matched' || !(r.playerId in currentScores)) {
      continue;
    }
    const existing = bestByPlayer.get(r.playerId);
    if (!existing || r.similarity > existing.similarity) {
      bestByPlayer.set(r.playerId, r);
    }
  }
  return applyScore(currentScores, correctOptionId, Array.from(bestByPlayer.values()));
}

export function quizRevealBubbles(
  currentScores: ScoreMap,
  nextScores: ScoreMap,
  correctOptionId: OptionId,
  recognitions: LockInRecognition[],
): LockInRecognition[] {
  const bestByPlayer = new Map<string, LockInRecognition>();
  for (const r of recognitions) {
    if (
      !r.playerId
      || r.optionId !== correctOptionId
      || r.reason !== 'matched'
      || (nextScores[r.playerId] ?? 0) - (currentScores[r.playerId] ?? 0) !== 100
    ) {
      continue;
    }
    const existing = bestByPlayer.get(r.playerId);
    if (!existing || r.similarity > existing.similarity) {
      bestByPlayer.set(r.playerId, r);
    }
  }
  return Array.from(bestByPlayer.values());
}
