# Changelog

## 0.2.0 (7 Dec 2026): live AI remediation

**Fixed**
- Live AI failed with 502 because `gemini-2.5-flash` has been retired (404).
  - The default chain is now `gemini-3.5-flash-lite` → `gemini-flash-lite-latest` → `gemini-3.8-flash` → `gemini-flash-latest`.
  - Retired model IDs trigger discovery of the available models.
- Free-tier "high demand" (503) and quota (429) errors:
  - per-model 60 s cooldown;
  - one extra server pass when every model is overloaded;
  - one automatic client retry.
- Urdu answers occasionally contained Hindi (Devanagari) or Bengali letters.
  - Added a prompt rule, word mapping, Indic-script detection and one regeneration.
- The mobile logo rendered without its background: a duplicate SVG gradient id pointed at the copy in the hidden sidebar.
- The planner form now restores its exam date, hours, intensity and topics from the saved plan after a reload.

**Improved**
- The dashboard hero has a "How it works" onboarding panel.
- The Urdu label in the language switch is now larger and uses the Nastaliq font.
- Softer heading letter-spacing.
- Clearer loading message in the tutor (free-tier AI can take 5–20 s).
- Server logs show the model used and the provider status for each AI call; responses carry an `X-AI-Model` header.

**Added**
- `tests/api-smoke.mjs`, a live API test (20 real requests), with saved evidence in `tests/evidence/`.
- Real production screenshots (`docs/screenshots/`), a cover image (`docs/brand/`), `docs/DEMO_SCRIPT.md` and `docs/devpost-story.md`.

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
