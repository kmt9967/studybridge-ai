"use client";

import { useState } from "react";
import { BookOpenText, Download, Printer, RefreshCw, Sparkles } from "lucide-react";
import { AIBanner, Toolbar } from "@/components/Controls";
import { Button, Card, EmptyState, ErrorBox, LangText, PageHeader, RichText, Skeleton } from "@/components/ui";
import { callApi } from "@/lib/api";
import { useActiveDoc, useSettings, useSummaries } from "@/lib/hooks";
import { sampleContext } from "@/lib/retrieve";
import { now } from "@/lib/store";
import { LANG_LABEL, LEVEL_LABEL, type SummaryResult } from "@/lib/types";

const TABS = [
  { id: "concise", label: "Concise" },
  { id: "detailed", label: "Detailed" },
  { id: "takeaways", label: "Key takeaways" },
  { id: "terms", label: "Glossary" },
  { id: "topics", label: "Topic breakdown" },
  { id: "revision", label: "Revision notes" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function toMarkdown(name: string, r: SummaryResult) {
  return [
    `# Study notes: ${name}`,
    "",
    "## Concise summary",
    r.conciseSummary,
    "",
    "## Detailed summary",
    r.detailedSummary,
    "",
    "## Key takeaways",
    ...r.keyTakeaways.map((t) => `- ${t}`),
    "",
    "## Glossary",
    ...r.definitions.map((d) => `- **${d.term}**: ${d.definition}`),
    "",
    "## Topic breakdown",
    ...r.topics.flatMap((t) => [`### ${t.title}`, ...t.points.map((p) => `- ${p}`), ""]),
    "## Revision notes",
    ...r.revisionNotes.map((t) => `- ${t}`),
    "",
    "_Generated with StudyBridge AI (Google Gemini). AI output can contain mistakes. Check against your textbook._",
  ].join("\n");
}

export default function SummariesPage() {
  const { doc } = useActiveDoc();
  const [settings] = useSettings();
  const [summaries, setSummaries] = useSummaries();
  const [tab, setTab] = useState<Tab>("concise");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = doc ? summaries[doc.id] : undefined;
  const stale = saved && (saved.lang !== settings.lang || saved.level !== settings.level);

  async function generate() {
    if (!doc) return;
    setLoading(true);
    setError(null);
    try {
      const { chunks, coverage } = sampleContext(doc.chunks);
      const result = await callApi<SummaryResult>("/api/summary", {
        lang: settings.lang,
        level: settings.level,
        docName: doc.name,
        chunks,
        coverage,
      });
      setSummaries((s) => ({ ...s, [doc.id]: { docId: doc.id, lang: settings.lang, level: settings.level, at: now(), result } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function download() {
    if (!doc || !saved) return;
    const blob = new Blob([toMarkdown(doc.name, saved.result)], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${doc.name.replace(/\.[^.]+$/, "")}-study-notes.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const r = saved?.result;
  const lang = saved?.lang ?? settings.lang;

  return (
    <>
      <PageHeader
        title="Summaries & Notes"
        subtitle="Concise and detailed summaries, key takeaways, a glossary of important terms, a topic breakdown and exam revision notes."
        icon={<BookOpenText className="h-5 w-5" />}
        actions={
          r ? (
            <>
              <Button variant="secondary" onClick={download}>
                <Download className="h-4 w-4" aria-hidden /> Export notes
              </Button>
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" aria-hidden /> Print
              </Button>
            </>
          ) : null
        }
      />
      <AIBanner />
      <div className="no-print">
        <Toolbar />
      </div>

      {!doc ? (
        <EmptyState icon={<BookOpenText className="h-6 w-6" />} title="No document selected">
          Upload or choose a document first.
        </EmptyState>
      ) : (
        <>
          <div className="no-print mb-6 flex flex-wrap items-center gap-3">
            <Button onClick={generate} loading={loading}>
              {r ? <RefreshCw className="h-4 w-4" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
              {r ? (stale ? `Regenerate in ${LANG_LABEL[settings.lang]} · ${LEVEL_LABEL[settings.level]}` : "Regenerate") : "Generate summary & notes"}
            </Button>
            {saved && (
              <span className="text-xs text-slate-500">
                Saved {new Date(saved.at).toLocaleString()} · {LANG_LABEL[saved.lang]} · {LEVEL_LABEL[saved.level]}
                {saved.result.coverage < 1 && ` · based on ${Math.round(saved.result.coverage * 100)}% of a long document`}
              </span>
            )}
          </div>
          {error && (
            <div className="mb-6">
              <ErrorBox message={error} onRetry={generate} />
            </div>
          )}
          {loading && !r && (
            <Card>
              <Skeleton lines={7} />
            </Card>
          )}
          {!r && !loading && !error && (
            <EmptyState icon={<Sparkles className="h-6 w-6" />} title="No summary yet">
              Generate a summary of <strong>{doc.name}</strong> in {LANG_LABEL[settings.lang]}.
            </EmptyState>
          )}
          {r && (
            <div className={loading ? "opacity-60 transition" : "transition"}>
              <div role="tablist" aria-label="Summary sections" className="no-print mb-4 flex flex-wrap gap-2">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                      tab === t.id
                        ? "bg-teal-700 text-white dark:bg-teal-600"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <Card className="text-[15px] leading-relaxed print:hidden">
                {tab === "concise" && <RichText text={r.conciseSummary} lang={lang} />}
                {tab === "detailed" && <RichText text={r.detailedSummary} lang={lang} />}
                {tab === "takeaways" && <RichText text={r.keyTakeaways.map((t) => `- ${t}`).join("\n")} lang={lang} />}
                {tab === "terms" && (
                  <LangText lang={lang}>
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {r.definitions.map((d) => (
                        <div key={d.term} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                          <dt className="font-bold text-teal-800 dark:text-teal-300">{d.term}</dt>
                          <dd className="mt-0.5 text-slate-700 dark:text-slate-300">{d.definition}</dd>
                        </div>
                      ))}
                    </dl>
                  </LangText>
                )}
                {tab === "topics" && (
                  <LangText lang={lang} className="space-y-5">
                    {r.topics.map((t) => (
                      <section key={t.title}>
                        <h3 className="mb-1.5 font-bold text-slate-900 dark:text-white">{t.title}</h3>
                        <ul className="list-disc space-y-1 ps-5">
                          {t.points.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </LangText>
                )}
                {tab === "revision" && <RichText text={r.revisionNotes.map((t) => `- ${t}`).join("\n")} lang={lang} />}
              </Card>
              {/* Print view: everything */}
              <div className="hidden print:block">
                <RichText text={toMarkdown(doc.name, r).replace(/^#+ /gm, "")} lang={lang} />
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
