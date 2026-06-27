import { GoogleGenAI } from '@google/genai';
import { FALLBACK_QUESTIONS, validateQuestions } from '../src/domain/game/questions.js';
import type { Question } from '../src/domain/game/types.js';

type GeminiConfig = {
  geminiApiKey?: string;
  model?: string;
};

const DEFAULT_MODEL = 'gemini-2.5-flash';

function extractJsonArray(text: string): unknown {
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }
  return JSON.parse(text.slice(start, end + 1));
}

export async function generateGeminiQuestions(
  config: GeminiConfig,
  topic: string,
  count: number,
): Promise<Question[]> {
  if (!config.geminiApiKey) {
    return FALLBACK_QUESTIONS.slice(0, count);
  }

  try {
    const client = new GoogleGenAI({ apiKey: config.geminiApiKey });
    const response = await client.models.generateContent({
      model: config.model ?? DEFAULT_MODEL,
      contents: `Create ${count} short party quiz questions about ${topic || 'fun group trivia'}.
Return only JSON. The JSON must be an array of objects with id, prompt, options, and correctOptionId.
Each options array must be exactly [{ "id": "A", "label": "..." }, { "id": "B", "label": "..." }].
correctOptionId must be either "A" or "B".`,
    });
    const parsed = extractJsonArray(response.text ?? '');
    const questions = validateQuestions(parsed);
    return questions.length > 0 ? questions.slice(0, count) : FALLBACK_QUESTIONS.slice(0, count);
  } catch {
    return FALLBACK_QUESTIONS.slice(0, count);
  }
}

export async function analyzeSnapshotWithGemini(
  config: GeminiConfig,
  imageBase64: string,
): Promise<{ faceCount: number; qualityHint: string }> {
  if (!config.geminiApiKey) {
    return {
      faceCount: 0,
      qualityHint: 'Gemini vision is not configured. Continue with manual player controls for the demo.',
    };
  }

  try {
    const client = new GoogleGenAI({ apiKey: config.geminiApiKey });
    const payload = imageBase64.includes(',') ? imageBase64.split(',').at(-1)! : imageBase64;
    const response = await client.models.generateContent({
      model: config.model ?? DEFAULT_MODEL,
      contents: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: payload,
          },
        },
        {
          text: 'Count visible human faces without identifying anyone. Return only JSON like {"faceCount":2,"qualityHint":"short hint"}.',
        },
      ],
    });
    const text = response.text ?? '';
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    const parsed = jsonStart >= 0 && jsonEnd > jsonStart
      ? JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as { faceCount?: unknown; qualityHint?: unknown }
      : {};
    return {
      faceCount: typeof parsed.faceCount === 'number' ? Math.max(0, Math.floor(parsed.faceCount)) : 0,
      qualityHint: typeof parsed.qualityHint === 'string' && parsed.qualityHint.trim()
        ? parsed.qualityHint.trim()
        : 'Snapshot analyzed. Keep everyone clearly visible for the demo.',
    };
  } catch {
    return {
      faceCount: 0,
      qualityHint: 'Gemini vision was unavailable. Continue with manual player controls for the demo.',
    };
  }
}
