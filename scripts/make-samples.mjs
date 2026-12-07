// Generates the downloadable sample study files (PDF, DOCX, TXT) in public/samples
// from the same synthetic text used by the built-in sample lesson.
// Run: node scripts/make-samples.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

const src = readFileSync(new URL("../src/lib/sample.ts", import.meta.url), "utf8");
const pages = [...src.matchAll(/`([\s\S]*?)`/g)].map((m) => m[1].replace(/\\`/g, "`")).filter((p) => p.length > 200);
if (pages.length !== 5) throw new Error(`expected 5 sample pages, got ${pages.length}`);
const out = new URL("../public/samples/", import.meta.url);
mkdirSync(out, { recursive: true });

// TXT
writeFileSync(new URL("photosynthesis-notes.txt", out), pages.join("\n\n"), "utf8");

// PDF: one sample page per PDF page, WinAnsi-safe characters only
const pdf = await PDFDocument.create();
const font = await pdf.embedFont(StandardFonts.Helvetica);
const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
const clean = (s) => s.replace(/[^\x20-\x7E°]/g, "-");
for (const text of pages) {
  const page = pdf.addPage([595, 842]);
  let y = 790;
  for (const para of text.split("\n")) {
    const isHeading = /^\d+\.\s/.test(para) || para.startsWith("Photosynthesis and Cellular");
    const f = isHeading ? bold : font;
    const size = isHeading ? 13 : 11;
    const words = clean(para).split(" ");
    let line = "";
    const lines = [];
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (f.widthOfTextAtSize(test, size) > 495) {
        lines.push(line);
        line = w;
      } else line = test;
    }
    lines.push(line);
    for (const l of lines) {
      page.drawText(l, { x: 50, y, size, font: f, color: rgb(0.1, 0.1, 0.12) });
      y -= size + 5;
    }
    if (!para.trim()) y -= 4;
  }
}
writeFileSync(new URL("photosynthesis-notes.pdf", out), await pdf.save());

// DOCX: headings become sections
const children = [];
for (const text of pages) {
  for (const para of text.split("\n")) {
    if (!para.trim()) continue;
    if (/^\d+\.\s/.test(para) || para.startsWith("Photosynthesis and Cellular")) {
      children.push(new Paragraph({ text: para, heading: para.startsWith("Photosynthesis and") ? HeadingLevel.TITLE : HeadingLevel.HEADING_1 }));
    } else {
      children.push(new Paragraph({ children: [new TextRun(para)] }));
    }
  }
}
const doc = new Document({ sections: [{ children }] });
writeFileSync(new URL("photosynthesis-notes.docx", out), await Packer.toBuffer(doc));
console.log("samples written");
