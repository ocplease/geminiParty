import { describe, expect, it } from 'vitest';
import { QUESTIONS, getQuestionById, validateQuestions } from './questions';

describe('QUESTIONS', () => {
  it('has exactly three World Cup 2026 questions', () => {
    expect(QUESTIONS).toHaveLength(3);
    expect(QUESTIONS.every((q) => q.id.startsWith('world-cup-2026-'))).toBe(true);
  });

  it('every option has an image asset path', () => {
    for (const q of QUESTIONS) {
      expect(q.options.every((o) => typeof o.imageUri === 'string' && o.imageUri.startsWith('/'))).toBe(true);
    }
  });
});

describe('getQuestionById', () => {
  it('returns the matching question', () => {
    expect(getQuestionById('world-cup-2026-host-countries')?.correctOptionId).toBe('A');
  });

  it('returns undefined for unknown ids', () => {
    expect(getQuestionById('does-not-exist')).toBeUndefined();
  });
});

describe('validateQuestions', () => {
  it('accepts a well-formed question list', () => {
    const valid = [{
      id: 'q1',
      prompt: 'p',
      options: [{ id: 'A', label: 'a' }, { id: 'B', label: 'b' }],
      correctOptionId: 'A',
    }];
    expect(validateQuestions(valid)).toEqual(valid);
  });

  it('rejects non-array input', () => {
    expect(validateQuestions(null)).toEqual([]);
  });

  it('rejects questions with options in the wrong order', () => {
    const bad = [{
      id: 'q1',
      prompt: 'p',
      options: [{ id: 'B', label: 'b' }, { id: 'A', label: 'a' }],
      correctOptionId: 'A',
    }];
    expect(validateQuestions(bad)).toEqual([]);
  });
});
