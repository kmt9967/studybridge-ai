# AI disclosure

The rules allow AI tools if participants "explain which tools they used and identify their own contributions" (Rules §3–4). This file states plainly who did what.

## 1. AI inside the product (runtime)
| What | Details |
|---|---|
| Model provider | Google Gemini API: `gemini-3.5-flash-lite` by default, with fallbacks `gemini-flash-lite-latest`, `gemini-3.8-flash` and `gemini-flash-latest` (verified live on 7 Dec 2026; `gemini-2.5-flash` had been retired and returned 404) |
| Where it is called | Server-side Next.js API routes (`src/server/gemini.ts`), with the key in the `GEMINI_API_KEY` environment variable |
| Used for | Document Q&A with citations, summaries and notes, quiz generation, flashcard generation, study plan generation, and translation into Urdu or Roman Urdu |
| Not AI | Text extraction (PDF.js, Mammoth), retrieval (BM25 keyword ranking, written in code), scoring, flashcard progress, storage, and all validation |

## 2. AI used to build the project (development)
| Tool | Role |
|---|---|
| **Anthropic Claude (Claude Code agent, model Claude Opus 5.5)** | Wrote most of the source code, the UI design, the logo SVG, the sample lesson text, the prompts, the test fixtures and the documentation (README, architecture, test report, submission text). It also ran the builds, browser tests, GitHub repository creation and Vercel deployment, working autonomously from a written brief. |

## 3. The participant's contribution (Khawaja Muhammad Talal)
**Verifiable from the written project brief:**
- Chose the hackathon and the problem: students who understand Urdu or Roman Urdu better than academic English.
- Defined the product: name (*StudyBridge AI*), tagline, target users and the complete feature list (document upload, grounded Q&A with references, three languages and three levels, summaries, quizzes, flashcards, planner, dashboard).
- Set the quality, honesty, security and privacy constraints: no fake metrics, no mock AI presented as real, secret handling, honest attribution.
- Owns the accounts used (GitHub, Vercel, Google AI Studio and Devpost) and is responsible for the final review and submission.

**To be completed by the participant before submitting.** Do not leave this as is; write only what is true:
- [ ] What you reviewed, tested or changed yourself in the code or design.
- [ ] What you learned (for example: how retrieval and grounding work, structured JSON output, right-to-left Urdu rendering).
- [ ] Any feature or wording you personally changed after the AI-generated first version.

## 4. Statement suitable for Devpost
> StudyBridge AI was built with significant help from an AI coding assistant (Anthropic Claude, used through Claude Code). I defined the problem, the target users, the product concept and the feature requirements, and I am responsible for reviewing and submitting the project. Claude generated most of the code, the interface design and the documentation from my brief. Inside the app, Google's Gemini API generates the explanations, summaries, quizzes, flashcards and study plans.
