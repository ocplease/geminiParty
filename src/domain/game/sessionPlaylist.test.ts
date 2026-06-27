import { describe, expect, it } from 'vitest';
import { createExactFaceTargets, createSessionPlaylist } from './sessionPlaylist';

describe('createExactFaceTargets', () => {
  it('creates two targets for one player', () => {
    expect(createExactFaceTargets(1)).toEqual([1, 1]);
  });

  it('keeps targets in range and avoids repeats while values remain unused', () => {
    const targets = createExactFaceTargets(4, 4, () => 1);
    expect(targets).toHaveLength(4);
    expect(targets.every((t) => t >= 1 && t <= 4)).toBe(true);
    expect(new Set(targets).size).toBe(4);
  });

  it('repeats targets only after all values have been used', () => {
    const targets = createExactFaceTargets(2, 5, () => 0);
    expect(new Set(targets.slice(0, 2)).size).toBe(2);
    expect(new Set(targets.slice(2, 4)).size).toBe(2);
    expect(targets.slice(2).every((t) => targets.slice(0, 2).includes(t))).toBe(true);
  });

  it('requires at least one player', () => {
    expect(() => createExactFaceTargets(0)).toThrow('At least one player is required');
  });
});

describe('createSessionPlaylist', () => {
  it('places three shuffled quiz rounds before exactly two Exact Faces rounds', () => {
    const playlist = createSessionPlaylist(
      ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'],
      3,
      () => 0.99,
    );
    expect(playlist).toEqual([
      { type: 'quiz', questionId: 'q6' },
      { type: 'quiz', questionId: 'q1' },
      { type: 'quiz', questionId: 'q2' },
      { type: 'exactFaces', roundId: 'exact-faces-1', targetFaceCount: 3 },
      { type: 'exactFaces', roundId: 'exact-faces-2', targetFaceCount: 2 },
    ]);
  });

  it('uses all available quiz rounds when fewer than three questions exist', () => {
    const playlist = createSessionPlaylist(['q1', 'q2'], 3, () => 0);
    expect(playlist.filter((r) => r.type === 'quiz')).toEqual([
      { type: 'quiz', questionId: 'q1' },
      { type: 'quiz', questionId: 'q2' },
    ]);
  });

  it('always emits exactly two exact-faces rounds at the end', () => {
    const playlist = createSessionPlaylist(['q1', 'q2', 'q3'], 4);
    const exactFaces = playlist.filter((r) => r.type === 'exactFaces');
    expect(exactFaces).toHaveLength(2);
    expect(playlist[playlist.length - 1].type).toBe('exactFaces');
    expect(playlist[playlist.length - 2].type).toBe('exactFaces');
  });
});
