import express from 'express';
import path from 'node:path';
import { z } from 'zod';
import { analyzeSnapshotWithGemini, generateGeminiQuestions } from './gemini.js';

type ServerOptions = {
  geminiApiKey?: string;
  geminiModel?: string;
  serveStatic?: boolean;
};

const questionRequestSchema = z.object({
  topic: z.string().max(120).optional().default('party games'),
  count: z.number().int().min(1).max(8).optional().default(3),
});

const visionRequestSchema = z.object({
  imageBase64: z.string().min(1),
});

export function createServerApp(options: ServerOptions = {}) {
  const app = express();
  const geminiConfig = {
    geminiApiKey: options.geminiApiKey ?? process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY,
    model: options.geminiModel ?? process.env.GEMINI_MODEL,
  };

  app.use(express.json({ limit: '8mb' }));

  app.get('/healthz', (_request, response) => {
    response.json({ ok: true });
  });

  app.get('/api/healthz', (_request, response) => {
    response.json({ ok: true });
  });

  app.post('/api/questions/generate', async (request, response) => {
    const parsed = questionRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: 'invalid question request' });
      return;
    }

    const questions = await generateGeminiQuestions(geminiConfig, parsed.data.topic, parsed.data.count);
    response.json({ questions });
  });

  app.post('/api/vision/analyze', async (request, response) => {
    const parsed = visionRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: 'imageBase64 is required' });
      return;
    }

    response.json(await analyzeSnapshotWithGemini(geminiConfig, parsed.data.imageBase64));
  });

  if (options.serveStatic ?? true) {
    const staticRoot = path.resolve(process.cwd(), 'dist');
    app.use(express.static(staticRoot));
    app.get(/.*/, (_request, response) => {
      response.sendFile(path.join(staticRoot, 'index.html'));
    });
  }

  return app;
}
