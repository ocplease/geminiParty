import type { Question } from './types.js';

export const QUESTIONS: Question[] = [
  {
    id: 'world-cup-2026-host-countries',
    prompt: 'Which countries are hosting the 2026 World Cup',
    options: [
      { id: 'A', label: 'Canada, Mexico and USA', imageUri: '/wc-canada-mexico-usa.png' },
      { id: 'B', label: 'Spain, Portugal and Morocco', imageUri: '/wc-spain-portugal-morocco.png' },
    ],
    correctOptionId: 'A',
  },
  {
    id: 'world-cup-2026-team-count',
    prompt: 'How many teams are in the 2026 World Cup',
    options: [
      { id: 'A', label: '32 teams', imageUri: '/wc-32-teams.png' },
      { id: 'B', label: '48 teams', imageUri: '/wc-48-teams.png' },
    ],
    correctOptionId: 'B',
  },
  {
    id: 'world-cup-2026-group-count',
    prompt: 'How many groups are in the first stage',
    options: [
      { id: 'A', label: '8 groups', imageUri: '/wc-8-groups.png' },
      { id: 'B', label: '12 groups', imageUri: '/wc-12-groups.png' },
    ],
    correctOptionId: 'B',
  },
];

export function getQuestionById(id: string): Question | undefined {
  return QUESTIONS.find((q) => q.id === id);
}

function isOptionId(value: unknown): value is 'A' | 'B' {
  return value === 'A' || value === 'B';
}

export function validateQuestions(value: unknown): Question[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((q): q is Question => {
    if (typeof q !== 'object' || q === null) return false;
    const c = q as Partial<Question>;
    if (
      typeof c.id !== 'string' || c.id.trim() === ''
      || typeof c.prompt !== 'string' || c.prompt.trim() === ''
      || !isOptionId(c.correctOptionId)
      || !Array.isArray(c.options) || c.options.length !== 2
    ) {
      return false;
    }
    return c.options[0]?.id === 'A'
      && c.options[1]?.id === 'B'
      && c.options.every((o: { label?: unknown }) => typeof o.label === 'string' && o.label.trim().length > 0);
  });
}
