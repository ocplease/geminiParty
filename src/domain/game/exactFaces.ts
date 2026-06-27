import type {
  FaceBox,
  LockInRecognition,
  ScoreBubble,
  ScoreMap,
} from './types';

export type ExactFacesResult = {
  isCorrectCount: boolean;
  detectedFaceCount: number;
  nextScores: ScoreMap;
  bubbles: ScoreBubble[];
};

export function resolveExactFacesRound(
  currentScores: ScoreMap,
  targetFaceCount: number,
  detections: FaceBox[],
  recognitions: LockInRecognition[],
): ExactFacesResult {
  const detectedFaceCount = detections.length;
  const nextScores = { ...currentScores };

  if (detectedFaceCount !== targetFaceCount) {
    return {
      isCorrectCount: false,
      detectedFaceCount,
      nextScores,
      bubbles: detections.map((faceBox) => ({
        faceBox,
        label: '0' as const,
        playerId: null,
      })),
    };
  }

  const bestByPlayer = new Map<string, LockInRecognition>();
  for (const recognition of recognitions) {
    if (
      recognition.reason !== 'matched'
      || !recognition.playerId
      || !(recognition.playerId in currentScores)
    ) {
      continue;
    }
    const existing = bestByPlayer.get(recognition.playerId);
    if (!existing || recognition.similarity > existing.similarity) {
      bestByPlayer.set(recognition.playerId, recognition);
    }
  }

  const bubbles: ScoreBubble[] = Array.from(bestByPlayer.values()).map((recognition) => {
    nextScores[recognition.playerId!] += 100;
    return {
      faceBox: recognition.faceBox,
      label: '+100',
      playerId: recognition.playerId,
    };
  });

  return { isCorrectCount: true, detectedFaceCount, nextScores, bubbles };
}
