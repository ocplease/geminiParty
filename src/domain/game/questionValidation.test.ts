import { describe, expect, it } from 'vitest';
import { FALLBACK_QUESTIONS, validateQuestions } from './questions';

describe('question validation', () => {
  it('accepts strict two-option A/B questions', () => {
    expect(validateQuestions(FALLBACK_QUESTIONS)).toHaveLength(3);
  });

  it('rejects Gemini output that is not demo-safe two-option JSON', () => {
    expect(validateQuestions([
      {
        id: 'bad',
        prompt: 'Pick one',
        options: [{ id: 'A', label: 'Only one option' }],
        correctOptionId: 'A',
      },
    ])).toEqual([]);
  });
});
