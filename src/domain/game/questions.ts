import type { Question } from './types.js';

export const FALLBACK_QUESTIONS: Question[] = [
  {
    id: 'party-fastest',
    prompt: 'Which party move gets people laughing fastest?',
    options: [
      { id: 'A', label: 'A dramatic entrance' },
      { id: 'B', label: 'A perfectly timed group selfie' },
    ],
    correctOptionId: 'B',
  },
  {
    id: 'gemini-cloud',
    prompt: 'What powers this deployed hackathon demo?',
    options: [
      { id: 'A', label: 'An iPhone-only native module' },
      { id: 'B', label: 'Google Cloud Run plus Gemini' },
    ],
    correctOptionId: 'B',
  },
  {
    id: 'answer-zone',
    prompt: 'How do players answer in GeminiParty?',
    options: [
      { id: 'A', label: 'Move into the left or right zone' },
      { id: 'B', label: 'Type a long response' },
    ],
    correctOptionId: 'A',
  },
];

function isOptionId(value: unknown): value is 'A' | 'B' {
  return value === 'A' || value === 'B';
}

export function validateQuestions(value: unknown): Question[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((question): question is Question => {
    if (typeof question !== 'object' || question === null) {
      return false;
    }
    const candidate = question as Partial<Question>;
    if (
      typeof candidate.id !== 'string'
      || candidate.id.trim() === ''
      || typeof candidate.prompt !== 'string'
      || candidate.prompt.trim() === ''
      || !isOptionId(candidate.correctOptionId)
      || !Array.isArray(candidate.options)
      || candidate.options.length !== 2
    ) {
      return false;
    }

    return candidate.options[0]?.id === 'A'
      && candidate.options[1]?.id === 'B'
      && candidate.options.every((option: { label?: unknown }) => (
        typeof option.label === 'string' && option.label.trim().length > 0
      ));
  });
}
