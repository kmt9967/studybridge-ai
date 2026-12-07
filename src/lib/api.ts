"use client";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

/**
 * POST to one of our API routes. Free-tier AI is sometimes briefly overloaded, so one automatic
 * retry is made for transient provider errors (overload/quota/timeout) before showing an error.
 */
export async function callApi<T>(path: string, body: unknown): Promise<T> {
  try {
    return await callOnce<T>(path, body);
  } catch (e) {
    const transient = e instanceof ApiError && (e.code === "provider" || e.code === "rate_limited" || e.code === "timeout");
    if (!transient) throw e;
    await new Promise((r) => setTimeout(r, 4000));
    return callOnce<T>(path, body);
  }
}

async function callOnce<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(70_000),
    });
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    throw new ApiError(timeout ? "The request timed out. Please try again." : "Network error. Check your connection and try again.", 0);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; code?: string };
    throw new ApiError(d.error || `Request failed (${res.status}).`, res.status, d.code);
  }
  return data as T;
}
