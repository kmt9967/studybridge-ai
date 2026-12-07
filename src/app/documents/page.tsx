"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Eye, EyeOff, FileStack, FileText, Loader2, Trash2, UploadCloud } from "lucide-react";
import { Button, Card, EmptyState, ErrorBox, PageHeader } from "@/components/ui";
import { extractFile, MAX_FILE_BYTES } from "@/lib/extract";
import { formatBytes, useActiveDoc, useChats, useDecks, useDocs, useMistakes, useSummaries } from "@/lib/hooks";
import { StorageFullError, uid } from "@/lib/store";
import type { StudyDoc } from "@/lib/types";

interface Job {
  id: string;
  name: string;
  size: number;
  state: "processing" | "done" | "error";
  message?: string;
}

export default function DocumentsPage() {
  const { docs, setDocs, sampleHidden, setSampleHidden } = useDocs();
  const { doc: active, setActiveId } = useActiveDoc();
  const [, setSummaries] = useSummaries();
  const [, setDecks] = useDecks();
  const [, setChats] = useChats();
  const [, setMistakes] = useMistakes();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | File[]) {
    const list = Array.from(files).slice(0, 5);
    for (const file of list) {
      const job: Job = { id: uid("j"), name: file.name, size: file.size, state: "processing" };
      setJobs((j) => [job, ...j]);
      const update = (patch: Partial<Job>) => setJobs((j) => j.map((x) => (x.id === job.id ? { ...x, ...patch } : x)));
      try {
        const doc = await extractFile(file);
        setDocs((prev) => [...prev, doc]);
        setActiveId(doc.id);
        update({ state: "done", message: `${doc.chunks.length} passages extracted${doc.truncated ? " (very long file: only the first part is kept)" : ""}` });
      } catch (e) {
        const message =
          e instanceof StorageFullError ? e.message : e instanceof Error ? e.message : "Could not process this file.";
        update({ state: "error", message });
      }
    }
  }

  function remove(d: StudyDoc) {
    if (d.kind === "sample") {
      setSampleHidden(true);
    } else {
      setDocs((prev) => prev.filter((x) => x.id !== d.id));
    }
    const drop = <T,>(rec: Record<string, T>) => {
      const next = { ...rec };
      delete next[d.id];
      return next;
    };
    setSummaries(drop);
    setDecks(drop);
    setChats(drop);
    setMistakes(drop);
    if (preview === d.id) setPreview(null);
  }

  return (
    <>
      <PageHeader
        title="Documents"
        subtitle="Upload PDF, DOCX or TXT study material (up to 10 MB). Files are read inside your browser; only the text passages needed for an AI request are sent to the AI provider."
        icon={<FileStack className="h-5 w-5" />}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`mb-6 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition ${
          drag ? "border-teal-500 bg-teal-50 dark:bg-teal-950/40" : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"
        }`}
      >
        <div className="mb-3 rounded-2xl bg-teal-50 p-3 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
          <UploadCloud className="h-7 w-7" aria-hidden />
        </div>
        <p className="font-bold text-slate-900 dark:text-white">Drag and drop your notes here</p>
        <p className="mt-1 text-sm text-slate-500">PDF, DOCX or TXT · max {formatBytes(MAX_FILE_BYTES)} · text-based PDFs (scanned images are not supported yet)</p>
        <Button className="mt-4" onClick={() => input.current?.click()}>
          Choose files
        </Button>
        <input
          ref={input}
          type="file"
          accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          multiple
          className="sr-only"
          aria-label="Upload study documents"
          data-testid="file-input"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <p className="mt-4 text-xs text-slate-500">
          No notes handy? Download our sample files:{" "}
          <a className="font-semibold text-teal-700 underline dark:text-teal-300" href="/samples/photosynthesis-notes.pdf" download>
            PDF
          </a>{" "}
          ·{" "}
          <a className="font-semibold text-teal-700 underline dark:text-teal-300" href="/samples/photosynthesis-notes.docx" download>
            DOCX
          </a>{" "}
          ·{" "}
          <a className="font-semibold text-teal-700 underline dark:text-teal-300" href="/samples/photosynthesis-notes.txt" download>
            TXT
          </a>
        </p>
      </div>

      {jobs.length > 0 && (
        <div className="mb-6 space-y-2" aria-live="polite">
          {jobs.slice(0, 5).map((j) =>
            j.state === "error" ? (
              <ErrorBox key={j.id} message={`${j.name}: ${j.message}`} />
            ) : (
              <div key={j.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900">
                {j.state === "processing" ? (
                  <Loader2 className="h-4 w-4 animate-spin text-teal-600" aria-hidden />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
                )}
                <span className="font-medium">{j.name}</span>
                <span className="text-slate-500">{formatBytes(j.size)}</span>
                <span className="ml-auto text-slate-500">{j.state === "processing" ? "Extracting text…" : j.message}</span>
              </div>
            ),
          )}
        </div>
      )}

      <h2 className="mb-3 text-lg font-bold text-slate-900 dark:text-white">Your library</h2>
      {docs.length === 0 ? (
        <EmptyState icon={<FileText className="h-6 w-6" />} title="No documents yet">
          Upload a file above to get started.{" "}
          {sampleHidden && (
            <button className="font-semibold text-teal-700 underline" onClick={() => setSampleHidden(false)}>
              Restore the sample lesson
            </button>
          )}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {docs.map((d) => (
            <Card key={d.id} className={active?.id === d.id ? "ring-2 ring-teal-500" : ""}>
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <FileText className="h-5 w-5" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-bold text-slate-900 dark:text-white" title={d.name}>
                    {d.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {d.kind === "sample" ? "Built-in sample" : d.kind.toUpperCase()} · {formatBytes(d.size)} · {d.chunks.length} passages ·{" "}
                    <span className="text-emerald-700 dark:text-emerald-400">Ready</span>
                    {d.truncated ? " · truncated" : ""}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant={active?.id === d.id ? "secondary" : "primary"} onClick={() => setActiveId(d.id)} disabled={active?.id === d.id}>
                  {active?.id === d.id ? "Studying now" : "Study this"}
                </Button>
                <Button variant="ghost" onClick={() => setPreview(preview === d.id ? null : d.id)} aria-expanded={preview === d.id}>
                  {preview === d.id ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                  {preview === d.id ? "Hide text" : "View text"}
                </Button>
                <Button variant="danger" onClick={() => remove(d)} aria-label={`Remove ${d.name}`}>
                  <Trash2 className="h-4 w-4" aria-hidden /> Remove
                </Button>
              </div>
              {preview === d.id && (
                <div className="mt-4 max-h-80 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-950">
                  {d.chunks.slice(0, 40).map((c) => (
                    <div key={c.id}>
                      <p className="text-xs font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400">{c.label}</p>
                      <p className="whitespace-pre-line text-slate-700 dark:text-slate-300">{c.text}</p>
                    </div>
                  ))}
                  {d.chunks.length > 40 && <p className="text-xs text-slate-500">…and {d.chunks.length - 40} more passages</p>}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      {sampleHidden && docs.length > 0 && (
        <p className="mt-4 text-sm text-slate-500">
          The sample lesson is hidden.{" "}
          <button className="font-semibold text-teal-700 underline" onClick={() => setSampleHidden(false)}>
            Restore it
          </button>
        </p>
      )}
    </>
  );
}
