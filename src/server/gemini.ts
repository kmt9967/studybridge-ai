import "server-only";

/**
 * Minimal Google Gemini client (REST, no SDK) with:
 * - server-side API key only (GEMINI_API_KEY),
 * - JSON structured output via responseSchema,
 * - timeout + model fallback on 404/429/5xx.
 */
export class AIError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: "not_configured" | "rate_limited" | "timeout" | "provider" | "invalid_output" | "blocked",
  ) {
    super(message);
  }
}

export function aiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

// Flash-Lite first: on the free tier it has the highest quota and lowest latency, and it handled every
// feature in testing; the larger Flash models are fallbacks.
const DEFAULT_MODELS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.8-flash", "gemini-flash-latest"];

function models(): string[] {
  const configured = (process.env.GEMINI_MODEL || "").split(",").map((s) => s.trim()).filter(Boolean);
  return [...new Set([...configured, ...DEFAULT_MODELS])];
}

export function primaryModel() {
  return lastGoodModel ?? models()[0];
}

/** Model that most recently returned a successful response on this instance. */
let lastGoodModel: string | null = null;
let discovered: Promise<string[]> | null = null;

/**
 * If a model id has been retired (HTTP 404), ask the API which Flash models this key can use,
 * so the app keeps working after Google renames models. Result is cached per server instance.
 */
function discoverFlashModels(key: string): Promise<string[]> {
  discovered ??= (async () => {
    try {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
        headers: { "x-goog-api-key": key },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      if (!res.ok) return [];
      const json = (await res.json()) as { models?: { name?: string; supportedGenerationMethods?: string[] }[] };
      return (json.models ?? [])
        .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
        .map((m) => (m.name ?? "").replace(/^models\//, ""))
        .filter((n) => /flash/.test(n) && !/(image|tts|audio|live|preview|exp|thinking)/.test(n))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
        .slice(0, 4);
    } catch {
      return [];
    }
  })();
  return discovered;
}

/** Models that recently answered 503/429 (overloaded) are skipped for a short cooldown. */
const COOLDOWN_MS = 60_000;
const cooling = new Map<string, number>();
const isCooling = (m: string) => (cooling.get(m) ?? 0) > Date.now();

type Schema = Record<string, unknown>;

export interface GenerateOptions {
  system: string;
  user: string;
  schema: Schema;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
}

export async function generateJSON<T>(opts: GenerateOptions): Promise<{ data: T; model: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new AIError(
      "AI is not configured on this server (missing GEMINI_API_KEY).",
      503,
      "not_configured",
    );
  }
  const body = {
    systemInstruction: { parts: [{ text: opts.system }] },
    contents: [{ role: "user", parts: [{ text: opts.user }] }],
    generationConfig: {
      temperature: opts.temperature ?? 0.3,
      maxOutputTokens: opts.maxOutputTokens ?? 8192,
      responseMimeType: "application/json",
      responseSchema: opts.schema,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    ],
  };

  let lastErr: AIError | null = null;
  const ordered = lastGoodModel ? [lastGoodModel, ...models().filter((m) => m !== lastGoodModel)] : models();
  // Try healthy models first; overloaded ones stay at the end as a last resort.
  const queue = [...ordered.filter((m) => !isCooling(m)), ...ordered.filter(isCooling)];
  const tried = new Set<string>();
  let discoveryDone = false;
  let overloaded = 0; // models that answered 503/429 in the current pass
  let secondPass = false;
  const deadline = Date.now() + (opts.timeoutMs ?? 55_000);
  for (let i = 0; i <= queue.length; i++) {
    if (i === queue.length) {
      // Free-tier demand spikes often hit every model at once. If every model was overloaded and there
      // is still time, wait briefly and make one more pass.
      if (secondPass || overloaded < tried.size || deadline - Date.now() < 15_000) break;
      secondPass = true;
      overloaded = 0;
      tried.clear();
      i = -1;
      await new Promise((r) => setTimeout(r, 2500));
      continue;
    }
    const model = queue[i];
    if (tried.has(model)) continue;
    tried.add(model);
    let res: Response | null = null;
    const started = Date.now();
    try {
      const remaining = deadline - Date.now();
      if (remaining < 3000) throw Object.assign(new Error("deadline"), { name: "TimeoutError" });
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(remaining),
          cache: "no-store",
        },
      );
    } catch (e) {
      console.error(`[gemini] ${model} fetch failed after ${Date.now() - started}ms`);
      const isTimeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      lastErr = new AIError(
        isTimeout ? "The AI took too long to respond. Please try again." : "Could not reach the AI service.",
        504,
        isTimeout ? "timeout" : "provider",
      );
      if (isTimeout) break;
      continue;
    }

    if (!res) continue;
    if (!res.ok) {
      // Never forward provider error bodies to the browser (they can echo request details).
      const detail = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 300);
      console.error(`[gemini] ${model} HTTP ${res.status} ${detail}`);
      if (res.status === 429 || res.status === 503) {
        cooling.set(model, Date.now() + COOLDOWN_MS);
        overloaded++;
      }
      if (res.status === 429) {
        lastErr = new AIError("The free AI quota is busy right now. Please wait a minute and try again.", 429, "rate_limited");
        continue;
      }
      if (res.status === 404 && !discoveryDone) {
        discoveryDone = true;
        for (const m of await discoverFlashModels(key)) if (!queue.includes(m)) queue.push(m);
      }
      if (res.status === 404 || res.status >= 500) {
        lastErr = new AIError("The AI service is temporarily unavailable. Please try again in a moment.", 502, "provider");
        continue;
      }
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        throw new AIError("The AI service rejected the request (server configuration problem).", 502, "provider");
      }
      lastErr = new AIError("The AI service returned an error.", 502, "provider");
      continue;
    }

    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
      promptFeedback?: { blockReason?: string };
    };
    if (json.promptFeedback?.blockReason) {
      throw new AIError("This request was blocked by the AI safety filter.", 422, "blocked");
    }
    const cand = json.candidates?.[0];
    const text = cand?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) {
      if (cand?.finishReason === "SAFETY") throw new AIError("The response was blocked by the AI safety filter.", 422, "blocked");
      lastErr = new AIError("The AI returned an empty response.", 502, "invalid_output");
      continue;
    }
    try {
      const data = JSON.parse(text) as T;
      cooling.delete(model);
      console.log(`[gemini] ok model=${model} ms=${Date.now() - started} finish=${cand?.finishReason ?? "?"}`);
      lastGoodModel = model;
      return { data, model };
    } catch {
      lastErr = new AIError("The AI returned a malformed response. Please try again.", 502, "invalid_output");
      continue;
    }
  }
  throw lastErr ?? new AIError("The AI service is unavailable.", 502, "provider");
}
