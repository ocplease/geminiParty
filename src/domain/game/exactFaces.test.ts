import { describe, expect, it } from 'vitest';
import { resolveExactFacesRound } from './exactFaces';
import type { FaceBox, LockInRecognition } from './types';

const box = (x: number): FaceBox => ({ x, y: 0.1, width: 0.2, height: 0.2 });

const recognition = (
  playerId: string | null,
  similarity: number,
  faceBox: FaceBox,
  reason: LockInRecognition['reason'] = 'matched',
): LockInRecognition => ({ playerId, optionId: null, similarity, faceBox, reason });

describe('resolveExactFacesRound', () => {
  it('scores a duplicate recognized player once using the highest-similarity face box', () => {
    const weaker = box(0.1);
    const stronger = box(0.6);
    const detections = [weaker, stronger];
    const result = resolveExactFacesRound(
      { p1: 200, p2: 0 },
      2,
      detections,
      [recognition('p1', 0.8, weaker), recognition('p1', 0.95, stronger)],
    );
    expect(result).toEqual({
      isCorrectCount: true,
      detectedFaceCount: 2,
      nextScores: { p1: 300, p2: 0 },
      bubbles: [{ faceBox: stronger, label: '+100', playerId: 'p1' }],
    });
  });

  it('allows an unknown face to satisfy the exact count without scoring it', () => {
    const detections = [box(0.1), box(0.6)];
    const result = resolveExactFacesRound(
      { p1: 0 },
      2,
      detections,
      [
        recognition('p1', 0.95, detections[0]),
        recognition(null, 0.2, detections[1], 'unknown_face'),
      ],
    );
    expect(result).toEqual({
      isCorrectCount: true,
      detectedFaceCount: 2,
      nextScores: { p1: 100 },
      bubbles: [{ faceBox: detections[0], label: '+100', playerId: 'p1' }],
    });
  });

  it('keeps scores unchanged and returns one zero bubble per detection for a wrong count', () => {
    const currentScores = { p1: 100, p2: 300 };
    const detections = [box(0.1), box(0.6)];
    const result = resolveExactFacesRound(
      currentScores,
      3,
      detections,
      [recognition('p1', 0.99, detections[0])],
    );
    expect(result).toEqual({
      isCorrectCount: false,
      detectedFaceCount: 2,
      nextScores: currentScores,
      bubbles: detections.map((faceBox) => ({ faceBox, label: '0', playerId: null })),
    });
    expect(result.nextScores).not.toBe(currentScores);
  });
});
