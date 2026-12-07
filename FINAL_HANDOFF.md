# Final handoff: StudyBridge AI (status at 7 Dec 2026, about 19:00 PKT)

**Status: submission-ready draft, NOT SUBMITTED.** Three items remain that only the participant can do (section 9).
The deadline is **Wed 10 Dec 2026, 03:00 PKT**.

## 1. Links
| | |
|---|---|
| Live app (live AI working) | https://studybridge-ai-ten.vercel.app |
| GitHub | https://github.com/kmt9967/studybridge-ai |
| Devpost project page | https://devpost.com/software/studybridge-ai-tpxikq |
| Devpost draft (edit / submit) | https://devpost.com/submit-to/31907-build-your-first-ai-app/manage/submissions/1338701-studybridge-ai/finalization |

## 2. AI provider and model
- **Google Gemini API**, free tier, called server-side only (`src/server/gemini.ts`).
- **Model chain:** `gemini-3.5-flash-lite` (default) → `gemini-flash-lite-latest` → `gemini-3.8-flash` → `gemini-flash-latest`.
- In testing, answers came from **gemini-3.5-flash-lite** and **gemini-flash-lite-latest**. The larger Flash models were overloaded or over quota on this free-tier key.
- The originally configured `gemini-2.5-flash` has been retired by Google and returns 404.

## 3. Issues found and fixed in this remediation pass
| Issue | Fix |
|---|---|
| Every AI call failed (502): `gemini-2.5-flash` retired (404) | New model chain, plus automatic discovery of available models when one is retired |
| Free-tier 503 "high demand" / 429 quota errors failed some calls | 60 s per-model cooldown, one server second pass, one browser retry. Final run: 20/20 on the first attempt |
| Urdu output contained stray Hindi or Bengali letters | Prompt rule, plus word and letter mapping to Urdu script, Indic detection and one regeneration. Re-test clean |
| Mobile logo rendered without its background (duplicate SVG gradient id) | Unique `useId()` id |
| Planner form lost its inputs after a reload | Fields default to the saved plan |
| Devpost story had duplicated and empty headings (the template was prepended to the story) | Whole field replaced with one cohesive story. The rendered page shows the 7 headings once each, with no extra sections |
| No gallery, thumbnail or real screenshots | Cover image, 12 captioned real screenshots, thumbnail uploaded |
| Judge onboarding | "How it works" panel on the dashboard, larger Nastaliq "اردو" switch label, clearer loading text |

## 4. Tests
See `TEST_REPORT.md`: 26 checks, all passing on production, four of them after a fix. The raw API evidence is in `tests/evidence/api-smoke-final.json` (20/20) and `api-smoke-final-urdu.json` (5/5).

## 5. Presentation materials
- **Cover / thumbnail:** `docs/brand/cover.png` (1500×1000; source `docs/brand/cover.html`).
- **Screenshots:** `docs/screenshots/01–16`, all real production screens with live AI output. None show failed requests.
- **Uploaded to Devpost:** the thumbnail and a 12-image gallery with captions, in order.
- **Demo video:** see section 7.

## 6. Repository and deployment
- **Deployment:** Vercel production (Hobby, $0), deployed with the CLI from the local repo. `/api/status` reports `aiConfigured: true`.
- **Repository contents:** README with live link, screenshots, install and environment instructions, architecture, AI disclosure, MIT license, test script and evidence. No credentials are committed.

## 7. Demo video
- **Made:** `docs/StudyBridge-AI-demo.mp4` (2 min 10 s, 1440×900, H.264, 4.9 MB, silent with on-screen captions).
- It is a real recording of the production app on 7 Dec 2026: dashboard, documents, the tutor in English, Urdu and Roman Urdu, the off-topic label, summary generation, quiz generation and scoring, flashcards, and the planner. All AI output in it is live Gemini output; no error screens appear.
- **Not uploaded.** Devpost's video field only accepts YouTube or Vimeo links, and publishing to your channel needs your decision. To use it, upload it as Unlisted and paste the link into *Video demo link*.
- The rules accept screenshots instead of a video, and the gallery already covers every feature.
- A narrated version can be recorded with `docs/DEMO_SCRIPT.md`.

## 8. Eligibility
**Not verified.** The hackathon is for **students above the age of majority**. Nothing in the account proves student status.

## 9. What you need to do
1. **What we learned:** in the Devpost story (Project details), replace the line *[PARTICIPANT REVIEW: …]* with your own sentence(s), or delete it if you agree with the listed lessons.
2. **Describe your contribution:** on the project page, right column under *Created by*, write in your own words what you did. Ideally, review or change some code yourself first; the rules ask projects to show "your own contribution and understanding".
3. **Optional video:** upload the demo MP4 (or record your own with `docs/DEMO_SCRIPT.md`) to YouTube as Unlisted, and paste the link into *Video demo link*.
4. **Submit:** only if you are an eligible student. Open the draft link, tick the terms box and click **Submit project**. Then confirm that Devpost shows the submitted state.

## 10. Decisions made independently
- Flash-Lite is the default model, because it was the only tier consistently available on the free key. The larger models stay as fallbacks.
- The demo uses the free tier with no billing. The rate limits (25 per 10 min per visitor, 400 per day per instance) are unchanged.
- Gallery order and captions, the cover design (a "Powered by Google Gemini" badge as a factual statement), and the story wording were all chosen by me. The story discloses AI-assisted development by Anthropic Claude.
- The story's "What we learned" lists lessons from the build, not personal claims, plus a marker for your own words.

## 11. Costs
**$0.** No purchases, subscriptions or paid tiers.
