import type { LockInRecognition, OptionId, ScoreMap } from './types.js';

const CORRECT_ANSWER_POINTS = 100;

export function applyLockIn(
  currentScores: ScoreMap,
  correctOptionId: OptionId,
  recognitions: LockInRecognition[],
): ScoreMap {
  const nextScores = { ...currentScores };
  const scoredPlayers = new Set<string>();

  for (const recognition of recognitions) {
    if (
      recognition.reason !== 'matched'
      || recognition.optionId !== correctOptionId
      || !recognition.playerId
      || scoredPlayers.has(recognition.playerId)
    ) {
      continue;
    }

    nextScores[recognition.playerId] = (nextScores[recognition.playerId] ?? 0) + CORRECT_ANSWER_POINTS;
    scoredPlayers.add(recognition.playerId);
  }

  return nextScores;
}
