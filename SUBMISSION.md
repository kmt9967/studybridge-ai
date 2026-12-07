# Devpost submission content

**Draft:** https://devpost.com/submit-to/31907-build-your-first-ai-app/manage/submissions/1338701-studybridge-ai/project-overview

| Field | Value |
|---|---|
| Project name | StudyBridge AI |
| Tagline | Learn without language barriers: an AI study assistant that explains your notes in English, Urdu and Roman Urdu. |
| Built with | next.js, typescript, react, tailwindcss, google-gemini, pdf.js, mammoth, zod, vercel |
| Try it out | https://studybridge-ai-ten.vercel.app · https://github.com/kmt9967/studybridge-ai |
| Video | _none yet (see `docs/DEMO_SCRIPT.md`)_ |
| Gallery | `docs/screenshots/*.png` (real screenshots of the running app) |

> ⚠️ Sections marked **[PARTICIPANT]** must be written or confirmed by Khawaja Muhammad Talal personally. They describe personal contribution and learning, which an AI cannot honestly state on your behalf.

---

## About the project (Devpost "Project Story", Markdown)

## Inspiration
In Pakistan, most secondary and university students study from English textbooks and notes, but many think, ask questions and explain ideas most comfortably in **Urdu or Roman Urdu**. When a concept doesn't click, the usual options are expensive tuition or a general chatbot that doesn't know *your* notes and never shows where an answer came from. We wanted a study companion that works on the student's own material and bridges the language gap without making things up.

## What it does
StudyBridge AI turns any study document into an interactive learning experience:

- **Upload notes** (PDF, DOCX or TXT). They are parsed in the browser into passages labelled by page or section. A built-in sample lesson lets you try it instantly.
- **Ask AI Tutor:** ask questions in English, اردو or Roman Urdu. Every answer is labelled **From your document** (with page/section citations, each checked word-for-word and marked *quote verified*), **General explanation**, or **Not answered by this document**. Follow-up questions keep the context.
- **Three languages × three levels:** English, Urdu (right-to-left Nastaliq rendering) and Roman Urdu, each at Beginner, Intermediate or Detailed level.
- **Summaries & Notes:** concise and detailed summaries, key takeaways, a glossary, a topic breakdown and revision notes, exportable to Markdown or printable.
- **Quiz:** multiple-choice questions with adjustable count and difficulty, instant scoring, explanations with the source page, and a **Review my mistakes** mode built from wrong answers.
- **Flashcards:** flip cards, keyboard controls, *I know this / Review later*, a progress bar, a session-complete screen and CSV export.
- **Study Planner:** enter your exam date, daily study time, topics and intensity, and get an editable day-by-day plan with spaced revision.
- **Dashboard:** your real progress (documents, quiz scores, flashcards known, plan completion), all calculated locally.

## How we built it
- **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4**, deployed on **Vercel**.
- **Document processing in the browser:** PDF.js for PDFs and Mammoth for DOCX, with magic-byte validation, size limits and scanned-PDF detection. The original file never leaves the device.
- **Retrieval:** short documents are sent whole, which lets an Urdu question about English notes still find the answer. Long documents use a BM25 keyword ranker written in TypeScript, or an even sample for summaries and quizzes.
- **AI:** the **Google Gemini API** (free tier) is called only from server-side API routes, with **structured JSON output** (`responseSchema`) for every feature.
- **Validation:** Zod validates requests. The server also validates every AI response:
  - quizzes must have exactly 4 distinct options and one correct answer;
  - plan dates are re-keyed to the real calendar;
  - citations must point to real passages and are checked verbatim.
- **Safety:**
  - uploaded text is wrapped and declared untrusted, so instructions hidden in a document are ignored (prompt-injection defence);
  - same-origin checks, per-IP rate limiting, a daily cap and request size limits protect the public demo;
  - the API key exists only on the server.
- **Privacy by design:** no accounts and no database. Progress lives in the browser's localStorage, with a one-click delete.

## Challenges we ran into
- **Grounding vs helpfulness:** students ask questions their notes don't answer. We had the model classify every answer (document / general / not found) and verified its quotes against the source text, so a confident-sounding answer can't pretend to come from the notes.
- **Urdu rendering:** Nastaliq script needs right-to-left layout, a proper font and much taller line height, or letters get clipped. Mixed English terms inside Urdu text also need care.
- **Cross-language retrieval:** keyword search fails when the question is in Urdu script and the notes are in English. Sending the whole document for typical note sizes, with keyword ranking only for long documents, solved this for common cases.
- **Reliable structured output:** AI output is validated and normalised on the server rather than trusted, so the UI never shows a broken quiz or a malformed plan.

## Accomplishments that we're proud of
- A complete, working learning loop (understand → summarise → test → memorise → plan) on the student's own material.
- Honest AI: answers are labelled by source, quotes are verified, and there are no fake answers or fake statistics anywhere in the app.
- Real Urdu support, not just translated button labels.

## What we learned
**[PARTICIPANT]** Write this in your own words. Only include what you actually learned. Possible starting points, if true for you:
- how document Q&A works (chunking, retrieval and grounding);
- how structured JSON output makes LLM responses reliable;
- how to render right-to-left Urdu on the web;
- how to keep API keys server-side and protect a public AI demo.

## What's next for StudyBridge AI
- OCR for scanned notes and handwritten pages.
- Voice questions and spoken explanations in Urdu.
- Spaced-repetition scheduling for flashcards across days.
- Syllabus packs for Pakistani boards (Matric/FSc), with teacher-shared notes.
- An offline-friendly mobile app (PWA).

## AI implementation and AI-assisted development disclosure
- **In the app:** Google Gemini (`gemini-2.5-flash`, with fallbacks) generates the tutor answers, summaries, quizzes, flashcards and study plans from the student's uploaded text. Everything else (extraction, retrieval, scoring, progress tracking and validation) is ordinary code.
- **Building the app:** StudyBridge AI was built with significant help from an AI coding assistant (**Anthropic Claude, via Claude Code**). Claude generated most of the source code, the UI design, the logo, the sample lesson and the documentation from a detailed written brief.

## My contribution
**[PARTICIPANT]** Confirm and expand with only true statements, for example:
> I came up with the idea and the target users, wrote the product brief with the complete feature list and the quality, privacy and honesty requirements, chose the hackathon category, and reviewed and tested the result. [Add anything you changed, tested or decided yourself.]
