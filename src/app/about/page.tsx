"use client";

import { useState } from "react";
import { Bot, Code2, Info, Lock, ShieldCheck, Trash2 } from "lucide-react";
import { Button, Card, PageHeader } from "@/components/ui";
import { useAIStatus } from "@/lib/hooks";
import { clearAllData } from "@/lib/store";

export default function AboutPage() {
  const status = useAIStatus();
  const [cleared, setCleared] = useState(false);
  return (
    <>
      <PageHeader title="About & Privacy" subtitle="How StudyBridge AI works, what is sent to the AI provider, and how it was built." icon={<Info className="h-5 w-5" />} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Bot className="h-4 w-4 text-teal-600" aria-hidden /> How the AI works
          </h2>
          <ul className="list-disc space-y-1.5 ps-5 text-sm text-slate-700 dark:text-slate-300">
            <li>Your file is read inside your browser (PDF.js for PDF, Mammoth for DOCX) and split into passages labelled by page or section.</li>
            <li>
              For each request, the passages relevant to your question (or the whole document if it is short) are sent to our server, which calls{" "}
              <strong>{status?.provider ?? "Google Gemini"}</strong>
              {status?.model ? ` (${status.model})` : ""} with structured JSON output.
            </li>
            <li>The server validates every AI response: quiz answers must have exactly 4 options and one correct answer, and citations are checked against your text (&ldquo;quote verified&rdquo;).</li>
            <li>Answers are labelled as <em>from your document</em>, <em>general explanation</em> or <em>not answered by this document</em>.</li>
            <li>Document text is treated as untrusted data, so instructions hidden inside a file are not followed.</li>
            <li>
              Live AI status:{" "}
              <strong className={status?.aiConfigured ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}>
                {status === undefined ? "checking…" : status?.aiConfigured ? "connected" : "not configured"}
              </strong>
              . There are no mock or pre-written answers. If the AI is unavailable you will see an error.
            </li>
          </ul>
        </Card>

        <Card>
          <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Lock className="h-4 w-4 text-teal-600" aria-hidden /> Privacy
          </h2>
          <ul className="list-disc space-y-1.5 ps-5 text-sm text-slate-700 dark:text-slate-300">
            <li>There are no accounts and no database. Documents, chats, quiz results, flashcard progress and plans are stored only in this browser (localStorage).</li>
            <li>The original file is never uploaded. Only extracted text passages needed for an AI request are sent to the server and on to Google&rsquo;s Gemini API.</li>
            <li>The server does not store your text. Google processes API requests under its own terms; on free-tier API keys Google may use submitted content to improve its products, so <strong>do not upload personal or confidential documents</strong>.</li>
            <li>The public demo has request limits to prevent abuse.</li>
          </ul>
          <Button
            variant="danger"
            className="mt-4 px-0"
            onClick={() => {
              clearAllData();
              setCleared(true);
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden /> Delete all my StudyBridge data from this browser
          </Button>
          {cleared && <p className="text-sm text-emerald-700 dark:text-emerald-400">All local data was deleted.</p>}
        </Card>

        <Card>
          <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-teal-600" aria-hidden /> Limitations
          </h2>
          <ul className="list-disc space-y-1.5 ps-5 text-sm text-slate-700 dark:text-slate-300">
            <li>AI can make mistakes, including in Urdu and Roman Urdu wording. Always check important facts against your textbook or teacher.</li>
            <li>Scanned (image-only) PDFs are not supported: there is no OCR yet.</li>
            <li>Very long documents are sampled or searched by keyword, so a summary of a long book may not cover every chapter.</li>
          </ul>
        </Card>

        <Card>
          <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Code2 className="h-4 w-4 text-teal-600" aria-hidden /> How it was built
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            StudyBridge AI was created for the <em>Build Your First AI App 2026</em> hackathon. It is built with Next.js, TypeScript, Tailwind CSS and the Google Gemini API.
            The source code was written with substantial help from an AI coding assistant (Anthropic Claude). See <code>AI_DISCLOSURE.md</code> in the repository for exactly what was AI-generated and what the participant decided and reviewed.
          </p>
        </Card>
      </div>
    </>
  );
}
