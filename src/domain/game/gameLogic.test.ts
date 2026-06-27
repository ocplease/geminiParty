import { describe, expect, it } from 'vitest';
import { applyLockIn } from './scoreEngine';
import { countFacesByOption, optionForFace } from './zoneMapper';
import type { AnswerZone, LockInRecognition } from './types';

const twoOptionZones: AnswerZone[] = [
  { optionId: 'A', rect: { x: 0, y: 0, width: 0.48, height: 1 } },
  { optionId: 'B', rect: { x: 0.52, y: 0, width: 0.48, height: 1 } },
];

describe('web game domain logic', () => {
  it('maps browser-normalized face boxes into the expected answer zone', () => {
    expect(optionForFace({ x: 0.1, y: 0.4, width: 0.12, height: 0.12 }, twoOptionZones)).toBe('A');
    expect(optionForFace({ x: 0.72, y: 0.4, width: 0.12, height: 0.12 }, twoOptionZones)).toBe('B');
    expect(optionForFace({ x: 0.47, y: 0.4, width: 0.08, height: 0.08 }, twoOptionZones)).toBeNull();
  });

  it('counts visible faces by option for a browser snapshot', () => {
    const counts = countFacesByOption([
      { x: 0.1, y: 0.4, width: 0.12, height: 0.12 },
      { x: 0.74, y: 0.4, width: 0.12, height: 0.12 },
      { x: 0.79, y: 0.5, width: 0.1, height: 0.1 },
    ], twoOptionZones);

    expect(counts).toEqual({ A: 1, B: 2 });
  });

  it('awards points only to matched players in the correct zone', () => {
    const recognitions: LockInRecognition[] = [
      { playerId: 'player-1', optionId: 'A', similarity: 1, faceBox: { x: 0.1, y: 0.2, width: 0.1, height: 0.1 }, reason: 'matched' },
      { playerId: 'player-2', optionId: 'B', similarity: 1, faceBox: { x: 0.7, y: 0.2, width: 0.1, height: 0.1 }, reason: 'matched' },
      { playerId: null, optionId: 'A', similarity: 0, faceBox: { x: 0.3, y: 0.2, width: 0.1, height: 0.1 }, reason: 'unknown_face' },
    ];

    expect(applyLockIn({ 'player-1': 0, 'player-2': 50 }, 'A', recognitions)).toEqual({
      'player-1': 100,
      'player-2': 50,
    });
  });
});
