# CLARY GO backend
Run: `npm install`, then `npm start`. Test: `npm test`.
AI: copy `.env.example` to `.env` and fill in any OpenAI-compatible chat completions URL, key and model. Without them, keyword rules are used.

- POST /api/analyze  { request }
- POST /api/answers  { analysis, answers: { q1: "..." } }
- POST /api/brief    analysis object -> { brief }, with brief.text ready to copy
