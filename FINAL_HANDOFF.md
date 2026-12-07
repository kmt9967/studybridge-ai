# Final handoff: StudyBridge AI (status at 7 Dec 2026, about 19:55 PKT)

**Status: submission-ready draft, NOT SUBMITTED.** Demo video published and linked; LinkedIn announcement published. Items that only the participant can do are in section 9.
The deadline is **Wed 10 Dec 2026, 03:00 PKT**.

## 1. Links
| | |
|---|---|
| Live app (live AI working) | https://studybridge-ai-ten.vercel.app |
| GitHub | https://github.com/kmt9967/studybridge-ai |
| Devpost project page | https://devpost.com/software/studybridge-ai-tpxikq |
| YouTube demo (public, Teqprotech) | https://youtu.be/P8kwl0AINpk |
| LinkedIn announcement | https://www.linkedin.com/feed/update/urn:li:activity:7535717888733814784/ |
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

## 7. Demo video (published)
- **URL:** https://youtu.be/P8kwl0AINpk. Teqprotech channel `UC4Eq1af3vSDgdhFk2HzV2nw` (@kmt9967, talal9967 account); identity checked in Studio before upload. **Public**, published 7 Dec 2026.
- **Title:** StudyBridge AI – Multilingual AI Study Assistant | Hackathon Project Demo
- **Description:** `docs/marketing/youtube-description.txt` (features, 7 chapters, AI-assisted development disclosure, not-sponsored note, app, Devpost and GitHub links).
- **Tags (22):** StudyBridge AI, AI study assistant, AI tutor, AI education, Google Gemini, Gemini AI, AI hackathon, Devpost hackathon, Build Your First AI App, Teqprotech, Talal Khawaja, AI document assistant, PDF AI assistant, AI flashcards, AI quiz generator, Urdu AI tutor, Roman Urdu AI, EdTech, Next.js AI app, Claude AI, multilingual AI, student productivity.
- **Settings:**
  - category Science & Technology, language English, Standard YouTube License;
  - comments on, basic moderation;
  - not made for kids;
  - paid promotion: No;
  - altered/synthetic content: No (a real screen recording; none of YouTube's listed cases apply);
  - no playlist: the channel has no AI or hackathon playlist, and I created none.
- **Thumbnail:** `docs/marketing/youtube-thumbnail.png` (1280×720; source `youtube-thumbnail.html`), live on YouTube.
- **File uploaded:** `docs/StudyBridge-AI-demo-1080p.mp4` (2:03, 1920×1080). It is the original recording, pillarboxed to 16:9, with one 9-second quiz loading wait sped up 4× and labelled on screen. The original `docs/StudyBridge-AI-demo.mp4` (1440×900, 2:10) is kept.
- **Privacy check:** I reviewed timestamped frame sheets of the finished MP4. They show the app only, with no paths, keys, emails or error screens.
- **Devpost:** the video URL is saved in *Video demo link*, and the public page embeds it. The story, its 7 headings (once each), 12 gallery images, links and team list are unchanged; I compared the form before and after saving.

## 7b. LinkedIn announcement (published)
- **URL:** https://www.linkedin.com/feed/update/urn:li:activity:7535717888733814784/ (share urn:li:share:7535717886124912641). Posted on the personal profile *Talal Khawaja* (linkedin.com/in/talalkhawaja), audience **Anyone**, comments Anyone.
- **Text:** `docs/marketing/linkedin-post.txt`, exactly as published. It includes the AI-assisted disclosure, a not-sponsored note, "submission is still being finalised", and the app, demo, GitHub and Devpost links.
- **Tagged:** Devpost (company page) and Teqprotech (company page), both picked from LinkedIn's suggestions. Google and Anthropic are not tagged, to avoid implying endorsement.
- **Hashtags:** #StudyBridgeAI #ArtificialIntelligence #EdTech #GenerativeAI #GeminiAI #ClaudeAI #Hackathon #NextJS #Pakistan
- **Image:** `docs/marketing/linkedin-announcement.png` (1200×627, real app screenshots; source `linkedin-announcement.html`), with alt text. LinkedIn's automatic link-preview card was removed so the image could be attached.
- Verified on the profile's activity page: the post appears once. No messages, invitations or profile edits were made.

## 8. Eligibility
**Not verified.** The hackathon is for **students above the age of majority**. Nothing in the account proves student status.

## 9. What you need to do
1. **What we learned:** in the Devpost story (Project details), replace the line *[PARTICIPANT REVIEW: …]* with your own sentence(s), or delete it if you agree with the listed lessons.
2. **Describe your contribution:** checked 7 Dec about 19:50 PKT: the box under *Created by* is still **empty** for both team members, so your text did not save. On the project page, click your entry under *Created by*, write it, and save. Ideally, review or change some code yourself first; the rules ask projects to show "your own contribution and understanding".
3. **Video:** done (https://youtu.be/P8kwl0AINpk is linked on Devpost).
4. **Submit:** only if you are an eligible student. Open the draft link, tick the terms box and click **Submit project**. Then confirm that Devpost shows the submitted state.

## 10. Decisions made independently
- Flash-Lite is the default model, because it was the only tier consistently available on the free key. The larger models stay as fallbacks.
- The demo uses the free tier with no billing. The rate limits (25 per 10 min per visitor, 400 per day per instance) are unchanged.
- Gallery order and captions, the cover design (a "Powered by Google Gemini" badge as a factual statement), and the story wording were all chosen by me. The story discloses AI-assisted development by Anthropic Claude.
- The story's "What we learned" lists lessons from the build, not personal claims, plus a marker for your own words.

## 11. Costs
**$0.** No purchases, subscriptions or paid tiers.
