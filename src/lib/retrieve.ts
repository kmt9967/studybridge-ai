import type { Chunk } from "./types";

/** Context budget (characters) sent to the model for a single request. */
export const CONTEXT_BUDGET = 48_000;

const STOP = new Set(
  "a an the and or of to in on for is are was were be by with as at from that this it its what which who how why when where do does did can could should would about into than then there their they them i you we he she me my your our not no yes ka ki ke ko hai hain se mein main aur kya kia ye yeh wo woh".split(
    " ",
  ),
);

function tokens(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKC")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

/**
 * Pick the passages to send to the model.
 * - Small documents: everything (best answers, no retrieval misses — and it lets Urdu questions
 *   about English notes work, where keyword search would fail).
 * - Large documents: BM25 keyword ranking for the question, then fill the budget.
 */
export function selectContext(chunks: Chunk[], query: string, budget = CONTEXT_BUDGET): Chunk[] {
  const total = chunks.reduce((n, c) => n + c.text.length, 0);
  if (total <= budget) return chunks;

  const q = tokens(query);
  const docs = chunks.map((c) => tokens(c.label + " " + c.text));
  const N = docs.length;
  const avg = docs.reduce((n, d) => n + d.length, 0) / Math.max(1, N);
  const df = new Map<string, number>();
  docs.forEach((d) => new Set(d).forEach((t) => df.set(t, (df.get(t) ?? 0) + 1)));
  const k1 = 1.4,
    b = 0.75;
  const scored = docs.map((d, i) => {
    const tf = new Map<string, number>();
    d.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + 1));
    let s = 0;
    for (const t of new Set(q)) {
      const f = tf.get(t);
      if (!f) continue;
      const idf = Math.log(1 + (N - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
      s += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.length) / avg)));
    }
    return { i, s };
  });
  const anyHit = scored.some((x) => x.s > 0);
  // No keyword overlap (e.g. question in Urdu script): fall back to an even sample of the document.
  const order = anyHit
    ? scored.sort((a, b2) => b2.s - a.s).map((x) => x.i)
    : evenOrder(N);
  const picked: number[] = [];
  let used = 0;
  for (const i of order) {
    const len = chunks[i].text.length;
    if (used + len > budget) continue;
    picked.push(i);
    used += len;
  }
  return picked.sort((a, b2) => a - b2).map((i) => chunks[i]);
}

/** Even sample across the document (used for summaries / quizzes of long documents). */
export function sampleContext(chunks: Chunk[], budget = CONTEXT_BUDGET): { chunks: Chunk[]; coverage: number } {
  const total = chunks.reduce((n, c) => n + c.text.length, 0);
  if (total <= budget) return { chunks, coverage: 1 };
  const picked: number[] = [];
  let used = 0;
  for (const i of evenOrder(chunks.length)) {
    const len = chunks[i].text.length;
    if (used + len > budget) continue;
    picked.push(i);
    used += len;
  }
  return { chunks: picked.sort((a, b) => a - b).map((i) => chunks[i]), coverage: used / total };
}

function evenOrder(n: number): number[] {
  // breadth-first bisection order: 0, n-1, mid, quarter points...
  const out: number[] = [];
  const seen = new Set<number>();
  const queue: [number, number][] = [[0, n - 1]];
  const push = (i: number) => {
    if (i >= 0 && i < n && !seen.has(i)) {
      seen.add(i);
      out.push(i);
    }
  };
  push(0);
  push(n - 1);
  while (queue.length) {
    const [lo, hi] = queue.shift()!;
    if (hi - lo < 2) continue;
    const mid = Math.floor((lo + hi) / 2);
    push(mid);
    queue.push([lo, mid], [mid, hi]);
  }
  for (let i = 0; i < n; i++) push(i);
  return out;
}
