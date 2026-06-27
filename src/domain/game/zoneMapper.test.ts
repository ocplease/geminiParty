import { describe, expect, it } from 'vitest';
import { countFacesByOption, optionForFace, TWO_OPTION_ZONES } from './zoneMapper';
import type { FaceBox } from './types';

const face = (x: number): FaceBox => ({ x, y: 0.4, width: 0.1, height: 0.2 });

describe('optionForFace', () => {
  it('maps a face on the left to option A', () => {
    expect(optionForFace(face(0.1), TWO_OPTION_ZONES)).toBe('A');
  });

  it('maps a face on the right to option B', () => {
    expect(optionForFace(face(0.8), TWO_OPTION_ZONES)).toBe('B');
  });

  it('returns null for a face centered on the midline gap', () => {
    expect(optionForFace({ x: 0.49, y: 0.4, width: 0.02, height: 0.2 }, TWO_OPTION_ZONES)).toBeNull();
  });
});

describe('countFacesByOption', () => {
  it('counts faces by their option zone', () => {
    expect(countFacesByOption([face(0.1), face(0.2), face(0.7)], TWO_OPTION_ZONES)).toEqual({
      A: 2,
      B: 1,
    });
  });

  it('returns zero counts for an empty list', () => {
    expect(countFacesByOption([], TWO_OPTION_ZONES)).toEqual({ A: 0, B: 0 });
  });
});
