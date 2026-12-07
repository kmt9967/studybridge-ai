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

function models(): string[] {
  const configured = (process.env.GEMINI_MODEL || "").split(",").map((s) => s.trim()).filter(Boolean);
  const defaults = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-2.5-flash-lite"];
  return [...new Set([...configured, ...defaults])];
}

export function primaryModel() {
  return models()[0];
}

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
  for (const model of models()) {
    let res: Response;
    try {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(opts.timeoutMs ?? 55_000),
          cache: "no-store",
        },
      );
    } catch (e) {
      const isTimeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      lastErr = new AIError(
        isTimeout ? "The AI took too long to respond. Please try again." : "Could not reach the AI service.",
        504,
        isTimeout ? "timeout" : "provider",
      );
      if (isTimeout) break;
      continue;
    }

    if (!res.ok) {
      // Never forward provider error bodies to the browser (they can echo request details).
      console.error(`[gemini] ${model} HTTP ${res.status}`);
      if (res.status === 429) {
        lastErr = new AIError("The free AI quota is busy right now. Please wait a minute and try again.", 429, "rate_limited");
        continue;
      }
      if (res.status === 404 || res.status >= 500) {
        lastErr = new AIError("The AI service is temporarily unavailable.", 502, "provider");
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
      return { data: JSON.parse(text) as T, model };
    } catch {
      lastErr = new AIError("The AI returned a malformed response. Please try again.", 502, "invalid_output");
      continue;
    }
  }
  throw lastErr ?? new AIError("The AI service is unavailable.", 502, "provider");
}
