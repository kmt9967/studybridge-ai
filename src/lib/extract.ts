"use client";

import type { Chunk, StudyDoc } from "./types";
import { uid } from "./store";

export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_DOC_CHARS = 400_000; // keeps browser storage and prompts reasonable
const TARGET_CHUNK = 1800; // characters per passage

export class ExtractError extends Error {}

const ALLOWED: Record<string, StudyDoc["kind"]> = {
  pdf: "pdf",
  docx: "docx",
  txt: "txt",
  md: "txt",
};

/** Strip path parts and unusual characters so a filename is safe to display and store. */
export function safeFileName(name: string) {
  const base = name.split(/[\\/]/).pop() || "document";
  const cleaned = base.replace(/[^\p{L}\p{N} ._()\-]/gu, "").replace(/\s+/g, " ").trim();
  return (cleaned || "document").slice(0, 120);
}

export function detectKind(file: File): StudyDoc["kind"] | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return ALLOWED[ext] ?? null;
}

function normalise(text: string) {
  return text
    .replace(/\u0000/g, "")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Split a long unit (page/section) into passages near paragraph boundaries. */
function splitUnit(text: string, label: string, startIndex: number): Chunk[] {
  const out: Chunk[] = [];
  const paras = text.split(/\n{2,}/);
  let buf = "";
  let part = 1;
  const flush = () => {
    if (!buf.trim()) return;
    out.push({ id: `c${startIndex + out.length + 1}`, label, text: buf.trim() });
    buf = "";
    part++;
  };
  for (const p of paras) {
    if (buf.length + p.length > TARGET_CHUNK && buf.length > 400) flush();
    if (p.length > TARGET_CHUNK * 1.5) {
      // very long paragraph: hard split on sentences
      const sentences = p.split(/(?<=[.!?۔])\s+/);
      for (const s of sentences) {
        if (buf.length + s.length > TARGET_CHUNK && buf.length > 400) flush();
        buf += (buf ? " " : "") + s;
      }
    } else {
      buf += (buf ? "\n\n" : "") + p;
    }
  }
  flush();
  // add part numbers when a unit produced several passages
  if (out.length > 1) out.forEach((c, i) => (c.label = `${label} (part ${i + 1})`));
  void part;
  return out;
}

function unitsToChunks(units: { label: string; text: string }[]): Chunk[] {
  const chunks: Chunk[] = [];
  for (const u of units) {
    const t = normalise(u.text);
    if (!t) continue;
    chunks.push(...splitUnit(t, u.label, chunks.length));
  }
  return chunks;
}

async function extractPdf(buf: ArrayBuffer) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const units: { label: string; text: string }[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    let text = "";
    let lastY: number | null = null;
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = item.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 2) text += item.hasEOL ? "\n" : "\n";
      else if (text && !text.endsWith(" ") && !text.endsWith("\n")) text += " ";
      text += item.str;
      lastY = y;
    }
    units.push({ label: `Page ${p}`, text: text.replace(/\n(?=[a-z])/g, " ") });
  }
  return units;
}

async function extractDocx(buf: ArrayBuffer) {
  const mammoth = await import("mammoth");
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buf });
  // Parse into sections by headings so references can point to "Section: <heading>"
  const dom = new DOMParser().parseFromString(html, "text/html");
  const units: { label: string; text: string }[] = [];
  let current = { label: "Introduction", text: "" };
  let n = 0;
  dom.body.childNodes.forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const txt = (node.textContent || "").trim();
    if (!txt) return;
    if (/^H[1-4]$/.test(node.tagName)) {
      if (current.text.trim()) units.push(current);
      n++;
      current = { label: `Section ${n}: ${txt.slice(0, 60)}`, text: txt + "\n\n" };
    } else if (node.tagName === "UL" || node.tagName === "OL") {
      node.querySelectorAll("li").forEach((li) => (current.text += "- " + (li.textContent || "").trim() + "\n"));
      current.text += "\n";
    } else {
      current.text += txt + "\n\n";
    }
  });
  if (current.text.trim()) units.push(current);
  return units;
}

function extractTxt(text: string) {
  // Group plain text into ~sections by blank-line separated blocks
  const blocks = normalise(text).split(/\n{2,}/);
  const units: { label: string; text: string }[] = [];
  let buf = "";
  for (const b of blocks) {
    if (buf && buf.length + b.length > TARGET_CHUNK) {
      units.push({ label: `Section ${units.length + 1}`, text: buf });
      buf = "";
    }
    buf += (buf ? "\n\n" : "") + b;
  }
  if (buf) units.push({ label: `Section ${units.length + 1}`, text: buf });
  return units;
}

export async function extractFile(file: File): Promise<StudyDoc> {
  const kind = detectKind(file);
  if (!kind) throw new ExtractError("Unsupported file type. Please upload a PDF, DOCX or TXT file.");
  if (file.size === 0) throw new ExtractError("This file is empty.");
  if (file.size > MAX_FILE_BYTES) throw new ExtractError("File is larger than 10 MB. Please upload a smaller file.");

  const buf = await file.arrayBuffer();
  let units: { label: string; text: string }[];
  try {
    if (kind === "pdf") {
      const head = new TextDecoder().decode(new Uint8Array(buf.slice(0, 5)));
      if (head !== "%PDF-") throw new ExtractError("This does not look like a valid PDF file.");
      units = await extractPdf(buf);
    } else if (kind === "docx") {
      const sig = new Uint8Array(buf.slice(0, 2));
      if (sig[0] !== 0x50 || sig[1] !== 0x4b) throw new ExtractError("This does not look like a valid DOCX file.");
      units = await extractDocx(buf);
    } else {
      units = extractTxt(new TextDecoder("utf-8").decode(buf));
    }
  } catch (e) {
    if (e instanceof ExtractError) throw e;
    const msg = e instanceof Error && /password/i.test(e.message) ? "This PDF is password-protected." : "We could not read this file. It may be damaged or in an unsupported format.";
    throw new ExtractError(msg);
  }

  let chunks = unitsToChunks(units);
  const total = chunks.reduce((n, c) => n + c.text.length, 0);
  if (total < 20) {
    throw new ExtractError(
      kind === "pdf"
        ? "No readable text found. This PDF may be a scanned image (OCR is not supported yet)."
        : "No readable text found in this file.",
    );
  }
  let truncated = false;
  if (total > MAX_DOC_CHARS) {
    let n = 0;
    chunks = chunks.filter((c) => (n += c.text.length) <= MAX_DOC_CHARS);
    truncated = true;
  }
  return {
    id: uid("d"),
    name: safeFileName(file.name),
    kind,
    size: file.size,
    addedAt: Date.now(),
    charCount: chunks.reduce((n, c) => n + c.text.length, 0),
    chunks,
    truncated,
  };
}
