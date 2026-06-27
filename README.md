# GeminiParty

Browser-playable party quiz migrated from the iOS-first AlwaysParty prototype for a Google Cloud / Gemini hackathon demo.

## Run locally

```sh
npm install
npm run dev
```

The Vite frontend runs with the Express API. Camera access requires localhost or HTTPS.

## Environment

```sh
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-2.5-flash
```

If no key is configured, the app uses bundled fallback questions and manual player controls so the demo remains playable.

## Verify

```sh
npm test
npm run typecheck
npm run build
```

## Cloud Run

```sh
gcloud builds submit --tag gcr.io/PROJECT_ID/geminiparty
gcloud run deploy geminiparty \
  --image gcr.io/PROJECT_ID/geminiparty \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=YOUR_KEY
```

The container listens on `$PORT` and exposes:

- `GET /healthz`
- `POST /api/questions/generate`
- `POST /api/vision/analyze`
