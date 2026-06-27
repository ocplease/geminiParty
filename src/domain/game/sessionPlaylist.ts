import type { GameRound } from './types.js';

const QUIZ_ROUNDS_PER_SESSION = 3;
const EXACT_FACE_ROUNDS_PER_SESSION = 2;

function createQuizRounds(
  questionIds: string[],
  roundCount = QUIZ_ROUNDS_PER_SESSION,
  random: () => number = Math.random,
): GameRound[] {
  const shuffled = [...questionIds];
  const quizRoundCount = Math.min(roundCount, shuffled.length);
  for (let i = 0; i < quizRoundCount; i += 1) {
    const swapIndex = i + Math.min(
      shuffled.length - i - 1,
      Math.floor(random() * (shuffled.length - i)),
    );
    [shuffled[i], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[i]];
  }
  return shuffled.slice(0, quizRoundCount).map((questionId) => ({ type: 'quiz', questionId }));
}

export function createExactFaceTargets(
  playerCount: number,
  roundCount = EXACT_FACE_ROUNDS_PER_SESSION,
  random: () => number = Math.random,
): number[] {
  if (playerCount < 1) {
    throw new Error('At least one player is required');
  }
  const targets: number[] = [];
  let unused: number[] = [];
  while (targets.length < roundCount) {
    if (unused.length === 0) {
      unused = Array.from({ length: playerCount }, (_, i) => i + 1);
    }
    const idx = Math.min(unused.length - 1, Math.floor(random() * unused.length));
    targets.push(unused.splice(idx, 1)[0]);
  }
  return targets;
}

export function createSessionPlaylist(
  questionIds: string[],
  playerCount: number,
  random: () => number = Math.random,
): GameRound[] {
  const quiz = createQuizRounds(questionIds, QUIZ_ROUNDS_PER_SESSION, random);
  const exactFaces = createExactFaceTargets(playerCount, EXACT_FACE_ROUNDS_PER_SESSION, random).map(
    (targetFaceCount, index) => ({
      type: 'exactFaces' as const,
      roundId: `exact-faces-${index + 1}`,
      targetFaceCount,
    }),
  );
  return [...quiz, ...exactFaces];
}
