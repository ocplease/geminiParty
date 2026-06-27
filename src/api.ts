import { FALLBACK_QUESTIONS, validateQuestions } from './domain/game/questions';
import type { Question } from './domain/game/types';

export type VisionAnalysis = {
  faceCount: number;
  qualityHint: string;
};

export async function generateQuestions(topic = 'party games'): Promise<Question[]> {
  const response = await fetch('/api/questions/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, count: 3 }),
  });
  if (!response.ok) {
    return FALLBACK_QUESTIONS;
  }
  const body = await response.json() as { questions?: unknown };
  const questions = validateQuestions(body.questions);
  return questions.length > 0 ? questions : FALLBACK_QUESTIONS;
}

export async function analyzeSnapshot(imageBase64: string): Promise<VisionAnalysis> {
  const response = await fetch('/api/vision/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64 }),
  });
  if (!response.ok) {
    return {
      faceCount: 0,
      qualityHint: 'Snapshot analysis is unavailable.',
    };
  }
  return await response.json() as VisionAnalysis;
}
