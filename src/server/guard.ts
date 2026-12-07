import "server-only";
import { AIError, primaryModel } from "./gemini";
import { fixUrduScript, hasIndicScript } from "./script";

/**
 * Best-effort abuse protection for the public demo.
 * In-memory, per server instance: serverless platforms may run several instances, so these
 * limits reduce abuse but are not a hard global guarantee.
 */
const WINDOW_MS = 10 * 60 * 1000;
const PER_IP = Number(process.env.RATE_LIMIT_PER_10_MIN || 25);
const DAILY_CAP = Number(process.env.DAILY_REQUEST_CAP || 400);
export const MAX_BODY_BYTES = 120_000;

const hits = new Map<string, number[]>();
let day = new Date().toISOString().slice(0, 10);
let dayCount = 0;

export class GuardError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || req.headers.get("x-real-ip") || "local").trim();
}

export function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return; // same-origin fetches from some browsers omit Origin on POST? (most send it)
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    if (new URL(origin).host !== host) throw new GuardError("Cross-origin requests are not allowed.", 403);
  } catch (e) {
    if (e instanceof GuardError) throw e;
    throw new GuardError("Invalid origin.", 403);
  }
}

export function rateLimit(req: Request) {
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    dayCount = 0;
  }
  if (dayCount >= DAILY_CAP) {
    throw new GuardError("The public demo reached its daily AI limit. Please try again tomorrow.", 429);
  }
  const ip = clientIp(req);
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= PER_IP) {
    throw new GuardError("Too many requests. Please wait a few minutes and try again.", 429);
  }
  list.push(now);
  hits.set(ip, list);
  dayCount++;
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
}

export async function readJson(req: Request): Promise<unknown> {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BODY_BYTES) throw new GuardError("Request is too large.", 413);
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) throw new GuardError("Request is too large.", 413);
  try {
    return JSON.parse(text);
  } catch {
    throw new GuardError("Invalid JSON body.", 400);
  }
}

export function errorResponse(e: unknown) {
  if (e instanceof GuardError) return Response.json({ error: e.message }, { status: e.status });
  if (e instanceof AIError) return Response.json({ error: e.message, code: e.code }, { status: e.status });
  if (e && typeof e === "object" && "issues" in e) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  console.error("[api] unexpected error", e instanceof Error ? e.message : e);
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

/** Wrap a handler with origin check, rate limit, body parsing and uniform errors. */
export function handler(fn: (body: unknown) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      checkOrigin(req);
      const body = await readJson(req);
      rateLimit(req);
      let out = await fn(body);
      if ((body as { lang?: unknown })?.lang === "ur") {
        out = fixUrduScript(out);
        // Small models occasionally mix in Hindi/Bengali letters; regenerate once if any remain.
        if (hasIndicScript(out)) {
          console.warn("[script] Indic characters in Urdu output, regenerating once");
          const retry = fixUrduScript(await fn(body));
          if (!hasIndicScript(retry)) out = retry;
        }
      }
      // primaryModel() is the model that just answered on this instance (diagnostic header).
      return Response.json(out, { headers: { "Cache-Control": "no-store", "X-AI-Model": primaryModel() } });
    } catch (e) {
      return errorResponse(e);
    }
  };
}
