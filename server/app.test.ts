import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createServerApp } from './app';

describe('Cloud Run API', () => {
  it('answers health checks', async () => {
    const app = createServerApp();

    await request(app)
      .get('/healthz')
      .expect(200)
      .expect({ ok: true });
  });

  it('returns fallback questions when Gemini is not configured', async () => {
    const app = createServerApp({ geminiApiKey: '' });

    const response = await request(app)
      .post('/api/questions/generate')
      .send({ topic: 'party games', count: 2 })
      .expect(200);

    expect(response.body.questions).toHaveLength(2);
    expect(response.body.questions[0].options.map((option: { id: string }) => option.id)).toEqual(['A', 'B']);
  });

  it('rejects invalid vision analysis payloads', async () => {
    const app = createServerApp();

    const response = await request(app)
      .post('/api/vision/analyze')
      .send({})
      .expect(400);

    expect(response.body.error).toBe('imageBase64 is required');
  });

  it('returns advisory vision fallback when Gemini is not configured', async () => {
    const app = createServerApp({ geminiApiKey: '' });

    const response = await request(app)
      .post('/api/vision/analyze')
      .send({ imageBase64: 'data:image/jpeg;base64,abc123' })
      .expect(200);

    expect(response.body).toEqual({
      faceCount: 0,
      qualityHint: 'Gemini vision is not configured. Continue with manual player controls for the demo.',
    });
  });
});
