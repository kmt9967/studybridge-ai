"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  CalendarCheck,
  FileStack,
  Layers,
  ListChecks,
  MessageCircleQuestion,
  Sparkles,
  Trophy,
} from "lucide-react";
import { AIBanner } from "@/components/Controls";
import { Card } from "@/components/ui";
import { useActiveDoc, useDecks, useDocs, usePlan, useQuizHistory, useSummaries } from "@/lib/hooks";

const TOOLS = [
  { href: "/assistant", title: "Ask AI Tutor", desc: "Ask questions about your notes and get answers with page references.", icon: MessageCircleQuestion },
  { href: "/summaries", title: "Summaries & Notes", desc: "Concise and detailed summaries, key terms and revision notes.", icon: BookOpenText },
  { href: "/quiz", title: "Quiz", desc: "Multiple-choice quizzes with scoring and explanations.", icon: ListChecks },
  { href: "/flashcards", title: "Flashcards", desc: "Flip cards, mark what you know, review the rest.", icon: Layers },
  { href: "/planner", title: "Study Planner", desc: "A day-by-day plan up to your exam date.", icon: CalendarCheck },
  { href: "/documents", title: "Documents", desc: "Upload PDF, DOCX or TXT study material.", icon: FileStack },
];

export default function Dashboard() {
  const { userDocs } = useDocs();
  const { doc, setActiveId } = useActiveDoc();
  const [history] = useQuizHistory();
  const [decks] = useDecks();
  const [summaries] = useSummaries();
  const [plan] = usePlan();

  const quizzes = history.length;
  const avg = quizzes ? Math.round((history.reduce((n, a) => n + a.score / a.total, 0) / quizzes) * 100) : null;
  const cardsKnown = Object.values(decks).reduce((n, d) => n + Object.values(d.status).filter((s) => s === "known").length, 0);
  const cardsTotal = Object.values(decks).reduce((n, d) => n + d.cards.length, 0);
  const allTasks = plan?.days.flatMap((d) => d.tasks) ?? [];
  const tasksDone = allTasks.filter((t) => t.done).length;

  const stats = [
    { label: "Documents uploaded", value: String(userDocs.length) },
    { label: "Quizzes taken", value: String(quizzes), sub: avg !== null ? `${avg}% average score` : "No quizzes yet" },
    { label: "Flashcards known", value: cardsTotal ? `${cardsKnown}/${cardsTotal}` : "0", sub: cardsTotal ? "across your decks" : "No decks yet" },
    {
      label: "Plan progress",
      value: allTasks.length ? `${Math.round((tasksDone / allTasks.length) * 100)}%` : "-",
      sub: allTasks.length ? `${tasksDone} of ${allTasks.length} tasks done` : "No plan yet",
    },
  ];

  return (
    <>
      <AIBanner />
      <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-700 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber-300/20 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-center">
        <div className="max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> English · اردو · Roman Urdu
          </p>
          <h1 className="text-3xl font-extrabold tracking-[-0.01em] sm:text-4xl">Understand your study material in the language you think in.</h1>
          <p className="mt-3 text-teal-50/90">
            Upload your notes, then ask questions, get summaries, practise with quizzes and flashcards, and plan your revision. Explanations
            come in English, Urdu or Roman Urdu, at the level you need.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/assistant"
              onClick={() => setActiveId("sample-photosynthesis")}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-teal-800 shadow hover:bg-teal-50"
            >
              Try the sample lesson <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/documents"
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Upload my notes
            </Link>
          </div>
        </div>
        <ol aria-label="How it works" className="hidden space-y-3 rounded-2xl bg-white/10 p-5 text-sm ring-1 ring-white/20 backdrop-blur lg:block">
          <li className="text-xs font-bold uppercase tracking-wide text-amber-200">How it works</li>
          {[
            ["1", "Pick the sample lesson or upload a PDF, DOCX or TXT"],
            ["2", "Choose English, اردو or Roman Urdu and your level"],
            ["3", "Ask questions, then revise with summaries, quizzes and flashcards"],
          ].map(([n, t]) => (
            <li key={n} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-300 text-xs font-extrabold text-teal-900">{n}</span>
              <span className="text-teal-50">{t}</span>
            </li>
          ))}
        </ol>
        </div>
      </section>

      <section aria-label="Your progress" className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{s.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{s.value}</p>
            {s.sub && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{s.sub}</p>}
          </Card>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2" aria-labelledby="tools-h">
          <h2 id="tools-h" className="mb-3 text-lg font-bold text-slate-900 dark:text-white">
            Learning tools
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {TOOLS.map(({ href, title, desc, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md dark:border-slate-700/70 dark:bg-slate-900 dark:hover:border-teal-700"
              >
                <div className="mb-3 inline-flex rounded-xl bg-teal-50 p-2.5 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                  {title}
                  <ArrowRight className="h-4 w-4 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden />
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{desc}</p>
              </Link>
            ))}
          </div>
        </section>

        <aside className="space-y-6">
          <Card>
            <h2 className="mb-1 font-bold text-slate-900 dark:text-white">Currently studying</h2>
            {doc ? (
              <>
                <p className="text-sm text-slate-600 dark:text-slate-400">{doc.name}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {doc.chunks.length} passages · {doc.charCount.toLocaleString()} characters
                  {summaries[doc.id] ? " · summary saved" : ""}
                </p>
                <Link href="/documents" className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
                  Change document →
                </Link>
              </>
            ) : (
              <p className="text-sm text-slate-600">No document yet.</p>
            )}
          </Card>
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Trophy className="h-4 w-4 text-amber-500" aria-hidden /> Recent quiz results
            </h2>
            {history.length ? (
              <ul className="space-y-2">
                {history
                  .slice(-5)
                  .reverse()
                  .map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate text-slate-600 dark:text-slate-400">{a.docName}</span>
                      <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                        {a.score}/{a.total}
                      </span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Take a quiz to see your results here.</p>
            )}
          </Card>
          <Card>
            <h2 className="mb-2 font-bold text-slate-900 dark:text-white">Recent documents</h2>
            {userDocs.length ? (
              <ul className="space-y-1.5 text-sm">
                {[...userDocs]
                  .sort((a, b) => b.addedAt - a.addedAt)
                  .slice(0, 4)
                  .map((d) => (
                    <li key={d.id}>
                      <button onClick={() => setActiveId(d.id)} className="truncate text-left text-slate-700 hover:text-teal-700 hover:underline dark:text-slate-300">
                        {d.name}
                      </button>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">You have not uploaded any documents yet. The built-in sample lesson is ready to try.</p>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
