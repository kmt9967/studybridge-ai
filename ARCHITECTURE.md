# Architecture

```mermaid
flowchart LR
  subgraph Browser["Student's browser"]
    U[Upload PDF / DOCX / TXT] --> X["Text extraction<br/>PDF.js · Mammoth"]
    X --> C["Passages with page/section labels"]
    C --> LS[("localStorage<br/>docs · chats · quiz history<br/>flashcard progress · plan")]
    C --> R["Retrieval<br/>whole doc if short, else BM25 / even sample"]
    UI["Next.js React UI<br/>Tutor · Summaries · Quiz · Flashcards · Planner"] --> R
  end
  R -- "JSON: question + selected passages<br/>(no file, no key)" --> API
  subgraph Vercel["Next.js server (Vercel)"]
    API["/api/ask · /summary · /quiz · /flashcards · /plan"] --> G["Guard<br/>origin check · rate limit · daily cap · size limit"]
    G --> Z["Zod input validation"]
    Z --> P["Prompt builder<br/>language + level rules<br/>untrusted-document wrapper"]
    P --> GM["Gemini client<br/>timeout · model fallback"]
    GM --> V["Output validation<br/>schema checks · citation verification"]
  end
  GM -- "HTTPS + server-side GEMINI_API_KEY" --> GEM[("Google Gemini API<br/>structured JSON output")]
  V -- "validated JSON" --> UI
```

## Why this architecture
| Decision | Reason |
|---|---|
| **Next.js 16 (App Router) + TypeScript + Tailwind 4** | One codebase for the UI and the server API routes; free, reliable Vercel hosting; type safety for the AI response shapes. |
| **Text extraction in the browser** | The original file never leaves the device (privacy). There is no upload size problem with serverless request limits (about 4.5 MB on Vercel), and there are no native dependencies on the server. |
| **Google Gemini (REST, `responseSchema`)** | It has a free tier (the rules encourage free tools), strong multilingual output including Urdu, and native JSON-schema output. Calling REST directly avoids SDK churn. |
| **No database, localStorage only** | No accounts or personal data stored server-side, and nothing to secure or pay for. The trade-off is that data is per-browser. |
| **Whole-document context for short documents, BM25 for long ones** | Gemini Flash has a large context window. Sending the whole of a typical set of class notes (≤ 48k characters) gives the best answers and lets an *Urdu* question about *English* notes work, which keyword search alone would miss. Long documents fall back to BM25 ranking, or an even sample for summaries and quizzes. |
| **Server-side validation of every AI output** | Judges and students only see well-formed results: 4 options and one correct index for quizzes, dates re-keyed by the server for plans, and citations checked word-for-word against the passage (shown as "quote verified"). |

## Request flow (Ask AI Tutor)
1. The browser picks passages (`src/lib/retrieve.ts`) and posts `{question, lang, level, chunks, history}` to `/api/ask`.
2. `handler()` (`src/server/guard.ts`) applies the checks in this order:
   - same-origin check;
   - a 120 kB body limit;
   - a per-IP limit (25 requests per 10 minutes);
   - a per-instance daily cap (400).
3. Zod validates the input (`src/server/features.ts`). It limits passages to 80 and 60k characters, and the question to 1,500 characters.
4. The prompt wraps passages in `<passage id location>` tags inside `<document>`. The system prompt tells the model the document is untrusted data and that it must cite passage IDs with verbatim quotes.
5. `generateJSON()` (`src/server/gemini.ts`) calls Gemini with `responseMimeType: application/json` and a 55 s overall deadline.
   - **Model chain:** `gemini-3.5-flash-lite` → `gemini-flash-lite-latest` → `gemini-3.8-flash` → `gemini-flash-latest` (`GEMINI_MODEL` entries go first). The model that last succeeded is tried first.
   - **Overload (503/429):** the model is put on a 60 s cooldown and the next one is tried. If every model was overloaded and time remains, the server waits 2.5 s and makes one more pass. The browser (`src/lib/api.ts`) also retries transient errors once.
   - **Retired model (404):** the server calls `GET /v1beta/models` once per instance and appends the available Flash models.
   - Provider error bodies are logged on the server only, never forwarded to the client. Successful responses carry an `X-AI-Model` header.
   - **Urdu output:** `src/server/script.ts` maps common Devanagari function words back to Urdu script. If any Indic-script letters remain, the request is regenerated once.
6. The response is validated and normalised:
   - grounding is one of `document`, `general` or `not_found`;
   - citations must reference real passage IDs, and their quotes are checked for verbatim presence.

## Multilingual handling
- Per-request language rules: English; Urdu in Perso-Arabic script with English technical terms in brackets once; Roman Urdu.
- Level rules: beginner, intermediate, detailed.
- The UI wraps AI text in `dir="rtl"` with the **Noto Nastaliq Urdu** font and a taller line height when the language is Urdu. User-typed text uses `dir="auto"`.

## Security notes
- `GEMINI_API_KEY` is read only in `server-only` modules. It is never sent to the client (`/api/status` returns only a boolean and the model name).
- `.env*` is git-ignored, with an explicit exception for `.env.example`.
- File validation:
  - extension allow-list;
  - magic-byte checks (`%PDF-` for PDF, `PK` for DOCX);
  - a 10 MB limit;
  - a 400k-character text cap;
  - empty or scanned-PDF detection;
  - filename sanitisation.
- AI text is rendered through a small React renderer (bold and bullets only). `dangerouslySetInnerHTML` is never used for model output.
- Rate limits are in-memory per serverless instance. They reduce abuse but are **not** a global guarantee.

## Folder map
```
src/app/            pages (dashboard, documents, assistant, summaries, quiz, flashcards, planner, about) + api routes
src/components/     AppShell (sidebar/theme), Controls (doc + language pickers), ui primitives, Logo
src/lib/            types, localStorage store, extraction, retrieval, sample lesson, client API wrapper
src/server/         gemini client, guard (limits/errors), features (prompts + schemas + validation)
scripts/            make-samples.mjs (generates public/samples/*.pdf|docx|txt)
tests/fixtures/     invalid / empty / prompt-injection test files
```
