# Deployment

| Item | Value |
|---|---|
| Live URL | **https://studybridge-ai-ten.vercel.app** (production alias; `studybridge-ai.vercel.app` was unavailable) |
| Host | Vercel, team `teqprotech`, **Hobby (free) plan**, project `studybridge-ai` |
| Repository | https://github.com/kmt9967/studybridge-ai (public) |
| First deployment | 7 Dec 2026 about 09:00 PKT, `vercel deploy --prod` from the local repo (CLI, not Git-integrated) |
| Cost | $0. Free Vercel Hobby and the Gemini free tier. No purchases. |

## Environment variables (Vercel › Project › Settings › Environment Variables)
| Name | Required | Notes |
|---|---|---|
| `GEMINI_API_KEY` | **yes, for AI** | **Set** (Production, encrypted Secret; added by the participant on 7 Dec 2026). The value is never displayed or committed. |
| `GEMINI_MODEL` | no | Comma-separated preference list, tried before the built-in defaults (`gemini-3.5-flash-lite`, `gemini-flash-lite-latest`, `gemini-3.8-flash`, `gemini-flash-latest`). |
| `RATE_LIMIT_PER_10_MIN` | no | Default 25 per IP per instance. |
| `DAILY_REQUEST_CAP` | no | Default 400 per instance per day. |

## Add or rotate the key and redeploy
```powershell
cd F:\ClaudeWorkspace\output\studybridge-ai
npx vercel env add GEMINI_API_KEY production --scope teqprotech   # paste the key when prompted
npx vercel deploy --prod --yes --scope teqprotech
```
For local testing, add a line `GEMINI_API_KEY=...` to `.env.local`. That file is git-ignored; it also holds a Vercel OIDC token created by `vercel link`.

## Verify after deploying
- `GET /api/status` → `{"aiConfigured":true,...}`
- Open `/assistant` with the sample lesson and ask a question. You should get an answer with a "From your document" badge and page citations.

## Current production status (7 Dec 2026, about 18:45 PKT)
- `GET /api/status` → `{"aiConfigured":true,"provider":"Google Gemini","model":"gemini-3.5-flash-lite"}` (the model shown is the last one that answered on that instance).
- The latest code is deployed with `vercel deploy --prod` from the latest commit on `master` (see `git log`); the production alias is `studybridge-ai-ten.vercel.app`.
- Live AI verified by `tests/api-smoke.mjs` (evidence in `tests/evidence/`) and in the browser (see `TEST_REPORT.md`).
- Server logs (`npx vercel logs --deployment studybridge-ai-ten.vercel.app --scope teqprotech`) show the model used for each request (`[gemini] ok model=…`) and any provider status codes. Provider error bodies are logged on the server only and never sent to the browser.

## Free-tier behaviour
The Gemini free tier sometimes returns 503 ("high demand") or 429 (quota). The app skips overloaded models for 60 s and retries once on the server and once in the browser. If all models stay busy, it shows a friendly "please try again" message. No fake answers are ever shown.
