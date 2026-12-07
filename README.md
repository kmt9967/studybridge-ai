<p align="center"><img src="public/icon.svg" width="72" alt="StudyBridge AI logo"></p>

# StudyBridge AI: Learn Without Language Barriers

An AI study assistant that turns difficult study material into explanations, summaries, quizzes, flashcards and study plans in **English, Urdu (اردو) or Roman Urdu**, at the level the student needs.

Built for **Build Your First AI App 2026** (Devpost, by Yasir Insights).

- **Live demo:** _see `DEPLOYMENT.md` (URL added after deployment)_
- **AI:** Google Gemini API (free tier), structured JSON output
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

## How the AI is used
- **Provider:** Google Gemini (`gemini-2.5-flash` by default, with fallbacks), called **server-side** from Next.js API routes.
- **Structured output:** every feature requests JSON that matches a schema (`responseSchema`). The server then validates it:
  - quizzes need exactly 4 distinct options and one correct index;
  - plan dates are re-keyed to the real calendar;
  - citations must reference real passages and are checked word-for-word.
- **Grounding:** the tutor is instructed to answer from the passages and cite them, to label general knowledge as such, and to say when the document does not cover the question.
- **Prompt-injection defence:** document text is wrapped and declared *untrusted data*, so instructions inside uploaded files are ignored (tested with `tests/fixtures/prompt-injection.txt`).

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the diagram and design decisions.

## Try it locally
```bash
git clone https://github.com/kmt9967/studybridge-ai.git
cd studybridge-ai
npm install
cp .env.example .env.local      # then put your free key from https://aistudio.google.com/apikey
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
