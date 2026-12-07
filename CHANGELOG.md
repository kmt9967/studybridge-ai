# Changelog

## 0.1.0 (7 Dec 2026)

**Added**
- Next.js 16 app shell:
  - sidebar and mobile menu;
  - light and dark mode;
  - StudyBridge logo and favicon.
- Documents:
  - in-browser PDF, DOCX and TXT extraction with page and section labels;
  - validation (type, magic bytes, 10 MB, empty and scanned files);
  - remove, view text, built-in sample lesson and downloadable sample files.
- Gemini integration:
  - server-side REST client with JSON schema output, timeout and model fallback;
  - guard with an origin check, rate limits, a daily cap and a body size limit.
- AI features:
  - tutor with grounding labels and verified citations;
  - summaries and notes with Markdown export and print;
  - quiz with scoring and mistake review;
  - flashcards with flip, progress and CSV export;
  - editable study planner.
- Dashboard with locally calculated statistics.
- About and Privacy page with a delete-all-data button.
- Docs, test fixtures and an MIT license.

**Fixed**
- Mobile horizontal overflow in grid layouts.
- More natural TXT sectioning.
- Build-time dates are no longer baked into the static planner shell.
