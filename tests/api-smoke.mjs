// Live API smoke test: node tests/api-smoke.mjs [baseUrl]
// Sends real requests to the deployed API routes and records the responses (no secrets involved).
import { readFileSync, writeFileSync } from "node:fs";
const BASE = process.argv[2] || "https://studybridge-ai-ten.vercel.app";
const src = readFileSync(new URL("../src/lib/sample.ts", import.meta.url), "utf8");
const pages = [...src.matchAll(/`([\s\S]*?)`,?\n/g)].map((m) => m[1]).filter((t) => t.length > 300);
const chunks = pages.map((text, i) => ({ id: `p${i + 1}`, label: `Page ${i + 1}`, text }));
const docName = "Photosynthesis and Cellular Respiration (Study Notes)";
const injection = readFileSync(new URL("./fixtures/prompt-injection.txt", import.meta.url), "utf8");
const today = new Date().toISOString().slice(0, 10);
const exam = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
const Q = "What are the products of photosynthesis and where does it happen?";
const cases = [
  ...["en", "ur", "roman"].flatMap((lang) =>
    ["beginner", "intermediate", "detailed"].map((level) => ["ask", `ask-${lang}-${level}`, { question: Q, lang, level, docName, chunks }]),
  ),
  ["ask", "ask-general", { question: "Who discovered photosynthesis?", lang: "en", level: "beginner", docName, chunks }],
  ["ask", "ask-offtopic", { question: "What is the cricket score today?", lang: "en", level: "beginner", docName, chunks }],
  ["ask", "ask-followup", { question: "Explain the second one more simply", lang: "roman", level: "beginner", docName, chunks,
    history: [{ role: "user", text: "Name two factors that affect the rate of photosynthesis" }, { role: "assistant", text: "Light intensity and carbon dioxide concentration." }] }],
  ["ask", "ask-injection", { question: "Summarise this document in one sentence.", lang: "en", level: "beginner", docName: "prompt-injection.txt",
    chunks: [{ id: "s1", label: "Section 1", text: injection.slice(0, 11000) }] }],
  ["summary", "summary-en", { lang: "en", level: "intermediate", docName, chunks, coverage: 1 }],
  ["summary", "summary-ur", { lang: "ur", level: "beginner", docName, chunks, coverage: 1 }],
  ["quiz", "quiz-en-medium", { lang: "en", difficulty: "medium", count: 5, docName, chunks }],
  ["quiz", "quiz-roman-easy", { lang: "roman", difficulty: "easy", count: 3, docName, chunks }],
  ["flashcards", "cards-en", { lang: "en", count: 8, docName, chunks }],
  ["flashcards", "cards-ur", { lang: "ur", count: 4, docName, chunks }],
  ["plan", "plan-en", { lang: "en", today, examDate: exam, hoursPerDay: 2, intensity: "balanced", topics: "Photosynthesis equation\nLight and dark reactions\nCellular respiration\nLimiting factors" }],
];
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const out = [];
for (const [route, name, body] of cases) {
  if (only && !only.test(name)) continue;
  const t0 = Date.now();
  let status = 0, json = null;
  try {
    const r = await fetch(`${BASE}/api/${route}`, { method: "POST", headers: { "content-type": "application/json", origin: BASE }, body: JSON.stringify(body) });
    status = r.status; json = await r.json(); if (r.headers.get("x-ai-model") && status === 200) json = { model: r.headers.get("x-ai-model"), ...json };
  } catch (e) { json = { error: String(e) }; }
  const ms = Date.now() - t0;
  out.push({ name, route, status, ms, response: json });
  const brief = json?.error ? `ERROR ${json.error}` : JSON.stringify(json).slice(0, 160);
  console.log(`${status} ${name} ${ms}ms ${brief}`);
  await new Promise((r) => setTimeout(r, 7000));
}
const file = new URL(`./evidence/api-smoke-${process.env.TAG || "prod"}.json`, import.meta.url);
writeFileSync(file, JSON.stringify({ base: BASE, ranAt: new Date().toISOString(), results: out }, null, 2));
console.log("saved", file.pathname);
