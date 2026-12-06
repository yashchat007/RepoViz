# RepoViz

Interactive repository maps with beginner-friendly file summaries.

## Environment

| Variable | Role |
| -------- | ---- |
| `GROQ_API_KEY` | **Primary** summarizer (Groq OpenAI-compatible API). |
| `GEMINI_API_KEY` | **Fallback** when Groq is missing, rate-limited, or exhausted (`gemini-4-hydrogen`). |
| `GROQ_MODELS` | Optional comma-separated Groq model IDs (rotation on 429). |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Cache summaries by file blob SHA. |

Copy `.env.example` to `.env.local` for development.

## Scripts

- `npm run dev` — local app
- `npm run build` — production build
- `npm test` — summarizer unit tests (rotation, batching, time budget)