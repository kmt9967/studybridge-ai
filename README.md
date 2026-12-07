<p align="center"><img src="public/icon.svg" width="72" alt="StudyBridge AI logo"></p>

# StudyBridge AI: Learn Without Language Barriers

An AI study assistant that turns difficult study material into explanations, summaries, quizzes, flashcards and study plans in **English, Urdu (اردو) or Roman Urdu**, at the level the student needs.

Built for **Build Your First AI App 2026** (Devpost, by Yasir Insights).

- **Live demo:** https://studybridge-ai-ten.vercel.app (no sign-up needed; click **Try the sample lesson**)
- **Devpost:** https://devpost.com/software/studybridge-ai-tpxikq
- **AI:** Google Gemini API (free tier, Gemini 3.5 Flash-Lite with automatic fallbacks), structured JSON output

![StudyBridge AI cover](docs/brand/cover.png)
- **Stack:** Next.js 16 · TypeScript · Tailwind CSS 4 · PDF.js · Mammoth · Zod

## The problem
Many students, including millions in Pakistan, study from English textbooks and notes while thinking and asking questions most comfortably in Urdu or Roman Urdu. Notes are often long and unstructured, and one-to-one tutoring is expensive. General chatbots can explain things, but they do not know *your* syllabus notes, and they rarely show where an answer came from.

## What it does
| Feature | Details |
|---|---|
| **Documents** | Upload PDF, DOCX or TXT (up to 10 MB), parsed in the browser into passages labelled by page or section. Shows size and status, rejects invalid or empty files, lets you remove files, and includes a built-in sample lesson plus downloadable sample files. |
| **Ask AI Tutor** | Chat about your document. Answers are labelled **From your document** (with page/section citations and "quote verified" checks), **General explanation**, or **Not answered by this document**. The conversation keeps context. |
| **3 languages × 3 levels** | English, اردو (right-to-left Nastaliq rendering) and Roman Urdu, each at Beginner, Intermediate or Detailed level. |
| **Summaries & Notes** | Concise and detailed summaries, key takeaways, glossary, topic breakdown and revision notes. Export to Markdown or print. |
| **Quiz** | Multiple-choice quiz with configurable count (3–15) and difficulty, scoring, explanations with source page, regeneration without repeats, and **Review my mistakes** mode. |
| **Flashcards** | Flip animation, previous/next and keyboard controls, progress bar, *I know this* / *Review later*, a session-complete screen, and CSV download. |
| **Study Planner** | Exam date, hours per day, topics and intensity produce an editable day-by-day plan with spaced revision. Tick, edit, add and delete tasks. |
| **Dashboard** | Real, locally calculated stats: documents, quiz scores, flashcards known, plan progress, recent documents and results. |
| Extras | Light/dark mode, mobile layout, skip link, keyboard support, reduced-motion support, and an About & Privacy page. |

No fake data: if live AI is unavailable, the app shows a clear notice and error messages instead of mock answers.

## Screenshots
Demo video (2 min, real recording of the live app): [`docs/StudyBridge-AI-demo.mp4`](docs/StudyBridge-AI-demo.mp4)

All screenshots are of the live production app with real Gemini responses (`docs/screenshots/`).

| | |
|---|---|
| ![Dashboard](docs/screenshots/01-dashboard.png) Dashboard | ![Tutor](docs/screenshots/03-tutor-english.png) AI Tutor with verified citations |
| ![Urdu](docs/screenshots/04-tutor-urdu.png) Urdu (right-to-left Nastaliq) | ![Roman Urdu](docs/screenshots/05-tutor-roman-urdu.png) Roman Urdu |
| ![Summary](docs/screenshots/06-summary.png) Summaries & notes | ![Quiz](docs/screenshots/08-quiz-results.png) Quiz scoring and explanations |
| ![Flashcards](docs/screenshots/10-flashcard-flipped.png) Flashcards | ![Planner](docs/screenshots/11-planner.png) Study planner |
| ![Mobile](docs/screenshots/16-mobile-composite.png) Mobile | ![Dark](docs/screenshots/13-tutor-dark.png) Dark mode |

## How the AI is used
- **Provider:** Google Gemini, called **server-side** from Next.js API routes (`src/server/gemini.ts`). The key never reaches the browser.
- **Models:** `gemini-3.5-flash-lite` by default, then `gemini-flash-lite-latest`, `gemini-3.8-flash` and `gemini-flash-latest`. You can override the order with `GEMINI_MODEL`.
- **Resilience:**
  - Overloaded models (503/429) are skipped for 60 s.
  - If every model is overloaded, the server waits and tries one more pass, and the browser retries once.
  - A retired model ID (404) triggers discovery of the currently available Flash models.
  - The `X-AI-Model` response header shows which model answered.
- **Structured output:** every feature requests JSON that matches a schema (`responseSchema`). The server then validates it:
  - quizzes need exactly 4 distinct options and one correct index;
  - plan dates are re-keyed to the real calendar;
  - citations must reference real passages and are checked word-for-word.
- **Grounding:** the tutor is instructed to answer from the passages and cite them, to label general knowledge as such, and to say when the document does not cover the question.
- **Prompt-injection defence:** document text is wrapped and declared *untrusted data*, so instructions inside uploaded files are ignored (tested with `tests/fixtures/prompt-injection.txt`).
- **Urdu script check:** Urdu output is checked for stray Hindi or Bengali (Indic-script) letters. Common shared words are mapped back to Urdu script, and the request is regenerated once if any Indic letters remain.

### Live API test
`node tests/api-smoke.mjs [baseUrl]` sends 20 real requests to the deployed API: tutor answers in all 3 languages × 3 levels, general, off-topic, follow-up and prompt-injection questions, summaries, quizzes, flashcards and a plan. It saves the responses to `tests/evidence/`.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the diagram and design decisions.

## Try it locally
```bash
git clone https://github.com/kmt9967/studybridge-ai.git
cd studybridge-ai
npm install
cp .env.example .env.local      # then set GEMINI_API_KEY to your free key from https://aistudio.google.com/apikey
npm run dev                     # http://localhost:3000
```
Without a key the app still runs: uploads, the library, saved results and flashcard study all work, and AI features show a clear "not configured" message.

Production build: `npm run build && npm start`. To regenerate the sample files, run `node scripts/make-samples.mjs`.

## Privacy
- There are no accounts and no database. Everything is stored in your browser's localStorage, and the About page has a delete-all button.
- The original file is never uploaded. Only the text passages needed for a request go to the server and on to Google's Gemini API.
- On free-tier keys, Google may use API content to improve its products. **Do not upload personal or confidential documents.**

## Limitations
- AI can be wrong, including in Urdu wording. Verify against your textbook.
- There is no OCR, so scanned image PDFs are rejected with a message.
- Long documents are searched or sampled rather than read in full.
- Demo rate limits are per server instance (best-effort).

## AI-assisted development disclosure
This project was built with substantial help from an AI coding assistant (**Anthropic Claude, via Claude Code**). The participant defined the product concept, target users, feature list and constraints. Claude wrote most of the code and documentation. Full details are in [`AI_DISCLOSURE.md`](AI_DISCLOSURE.md).

## Credits
- [Next.js](https://nextjs.org) (MIT), [React](https://react.dev) (MIT), [Tailwind CSS](https://tailwindcss.com) (MIT)
- [PDF.js / pdfjs-dist](https://github.com/mozilla/pdf.js) (Apache-2.0), [Mammoth](https://github.com/mwilliamson/mammoth.js) (BSD-2)
- [Zod](https://zod.dev) (MIT), [lucide-react](https://lucide.dev) icons (ISC), [clsx](https://github.com/lukeed/clsx) (MIT)
- Fonts: Plus Jakarta Sans and Noto Nastaliq Urdu (SIL Open Font License), via `next/font`
- Dev only: [pdf-lib](https://pdf-lib.js.org) (MIT) and [docx](https://docx.js.org) (MIT) to generate the sample files
- AI model: [Google Gemini API](https://ai.google.dev)
- Sample lesson text (photosynthesis and respiration notes) and the logo are original, created for this project.

## License
MIT. See [`LICENSE`](LICENSE).
