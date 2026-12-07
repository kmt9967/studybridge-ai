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
| `GEMINI_API_KEY` | **yes, for AI** | **Not set yet.** Create a free key at https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | no | Comma-separated preference list. |
| `RATE_LIMIT_PER_10_MIN` | no | Default 25 per IP per instance. |
| `DAILY_REQUEST_CAP` | no | Default 400 per instance per day. |

## Add the key and redeploy
```powershell
cd F:\ClaudeWorkspace\output\studybridge-ai
npx vercel env add GEMINI_API_KEY production --scope teqprotech   # paste the key when prompted
npx vercel deploy --prod --yes --scope teqprotech
```
For local testing, add a line `GEMINI_API_KEY=...` to `.env.local`. That file is git-ignored; it also holds a Vercel OIDC token created by `vercel link`.

## Verify after deploying
- `GET /api/status` → `{"aiConfigured":true,...}`
- Open `/assistant` with the sample lesson and ask a question. You should get an answer with a "From your document" badge and page citations.
