"use client";

import clsx from "clsx";
import { useState } from "react";
import { CheckCircle2, ListChecks, RefreshCw, RotateCcw, Sparkles, Trophy, XCircle } from "lucide-react";
import { AIBanner, Toolbar } from "@/components/Controls";
import { Button, Card, EmptyState, ErrorBox, LangText, PageHeader, Segmented, Skeleton } from "@/components/ui";
import { callApi } from "@/lib/api";
import { useActiveDoc, useMistakes, useQuizHistory, useSettings } from "@/lib/hooks";
import { sampleContext } from "@/lib/retrieve";
import { now, uid } from "@/lib/store";
import type { Difficulty, Lang, QuizQuestion } from "@/lib/types";

interface Session {
  docId: string;
  lang: Lang;
  difficulty: Difficulty;
  questions: QuizQuestion[];
  answers: (number | null)[];
  submitted: boolean;
  review: boolean; // a "review my mistakes" session
}

export default function QuizPage() {
  const { doc } = useActiveDoc();
  const [settings] = useSettings();
  const [history, setHistory] = useQuizHistory();
  const [mistakes, setMistakes] = useMistakes();
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [count, setCount] = useState(5);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const docMistakes = doc ? (mistakes[doc.id] ?? []) : [];
  const active = session && doc && session.docId === doc.id ? session : null;

  async function generate() {
    if (!doc) return;
    setLoading(true);
    setError(null);
    try {
      const { chunks } = sampleContext(doc.chunks);
      const avoid = active ? active.questions.map((q) => q.question.slice(0, 280)) : [];
      const { questions } = await callApi<{ questions: QuizQuestion[] }>("/api/quiz", {
        lang: settings.lang,
        difficulty,
        count,
        docName: doc.name,
        chunks,
        avoid,
      });
      setSession({ docId: doc.id, lang: settings.lang, difficulty, questions, answers: questions.map(() => null), submitted: false, review: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function startReview() {
    if (!doc || !docMistakes.length) return;
    const qs = docMistakes.slice(-10);
    setSession({ docId: doc.id, lang: settings.lang, difficulty, questions: qs, answers: qs.map(() => null), submitted: false, review: true });
  }

  function submit() {
    if (!active || !doc) return;
    const score = active.questions.reduce((n, q, i) => n + (active.answers[i] === q.correctIndex ? 1 : 0), 0);
    setSession({ ...active, submitted: true });
    const wrong = active.questions.filter((q, i) => active.answers[i] !== q.correctIndex);
    const right = new Set(active.questions.filter((q, i) => active.answers[i] === q.correctIndex).map((q) => q.question));
    setMistakes((m) => {
      const prev = (m[doc.id] ?? []).filter((q) => !right.has(q.question));
      const merged = [...prev, ...wrong.filter((w) => !prev.some((p) => p.question === w.question))].slice(-30);
      return { ...m, [doc.id]: merged };
    });
    if (!active.review) {
      setHistory((h) =>
        [
          ...h,
          { id: uid("q"), docId: doc.id, docName: doc.name, at: now(), score, total: active.questions.length, difficulty: active.difficulty, lang: active.lang },
        ].slice(-50),
      );
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const answered = active ? active.answers.filter((a) => a !== null).length : 0;
  const score = active?.submitted ? active.questions.reduce((n, q, i) => n + (active.answers[i] === q.correctIndex ? 1 : 0), 0) : 0;
  const docHistory = doc ? history.filter((h) => h.docId === doc.id) : [];

  return (
    <>
      <PageHeader
        title="Quiz"
        subtitle="Test yourself with AI-generated multiple-choice questions based on your document. Wrong answers are saved so you can review them later."
        icon={<ListChecks className="h-5 w-5" />}
      />
      <AIBanner />
      <Toolbar showLevel={false} />

      {!doc ? (
        <EmptyState icon={<ListChecks className="h-6 w-6" />} title="No document selected">
          Upload or choose a document first.
        </EmptyState>
      ) : (
        <>
          <Card className="mb-6">
            <div className="flex flex-wrap items-end gap-5">
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Difficulty</p>
                <Segmented<Difficulty>
                  label="Difficulty"
                  value={difficulty}
                  onChange={setDifficulty}
                  options={[
                    { value: "easy", label: "Easy" },
                    { value: "medium", label: "Medium" },
                    { value: "hard", label: "Hard" },
                  ]}
                />
              </div>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Questions</span>
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
                >
                  {[3, 5, 8, 10, 15].map((n) => (
                    <option key={n} value={n}>
                      {n} questions
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                <Button onClick={generate} loading={loading}>
                  {active ? <RefreshCw className="h-4 w-4" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
                  {active ? "New quiz" : "Generate quiz"}
                </Button>
                <Button variant="secondary" onClick={startReview} disabled={!docMistakes.length || loading}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> Review my mistakes ({docMistakes.length})
                </Button>
              </div>
            </div>
          </Card>

          {error && (
            <div className="mb-6">
              <ErrorBox message={error} onRetry={generate} />
            </div>
          )}
          {loading && (
            <Card className="mb-6">
              <Skeleton lines={6} />
            </Card>
          )}

          {active?.submitted && (
            <Card className="mb-6 flex flex-wrap items-center gap-4 border-teal-200 bg-gradient-to-r from-teal-50 to-amber-50 dark:border-teal-900 dark:from-teal-950/60 dark:to-amber-950/30">
              <Trophy className="h-10 w-10 text-amber-500" aria-hidden />
              <div className="flex-1">
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white" data-testid="quiz-score">
                  {score} / {active.questions.length}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {score === active.questions.length
                    ? "Perfect score. Excellent work!"
                    : score / active.questions.length >= 0.6
                      ? "Good job. Review the explanations below for the ones you missed."
                      : "Keep going. Read the explanations, then try “Review my mistakes”."}
                  {active.review && " (Review session, not added to your score history.)"}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setSession({ ...active, answers: active.questions.map(() => null), submitted: false })}>
                <RotateCcw className="h-4 w-4" aria-hidden /> Retry same quiz
              </Button>
            </Card>
          )}

          {active && !loading && (
            <ol className="space-y-4">
              {active.questions.map((q, qi) => {
                const chosen = active.answers[qi];
                return (
                  <li key={qi}>
                    <Card>
                      <LangText lang={active.lang}>
                        <p className="mb-3 font-semibold text-slate-900 dark:text-white">
                          <span className="me-2 text-teal-700 dark:text-teal-400">{qi + 1}.</span>
                          {q.question}
                        </p>
                        <div role="radiogroup" aria-label={`Question ${qi + 1}`} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {q.options.map((opt, oi) => {
                            const isCorrect = oi === q.correctIndex;
                            const isChosen = chosen === oi;
                            return (
                              <button
                                key={oi}
                                role="radio"
                                aria-checked={isChosen}
                                disabled={active.submitted}
                                onClick={() => {
                                  const answers = [...active.answers];
                                  answers[qi] = oi;
                                  setSession({ ...active, answers });
                                }}
                                className={clsx(
                                  "flex items-start gap-2 rounded-xl border px-3 py-2.5 text-start text-sm transition",
                                  !active.submitted && isChosen && "border-teal-600 bg-teal-50 ring-1 ring-teal-600 dark:bg-teal-950/50",
                                  !active.submitted && !isChosen && "border-slate-200 hover:border-teal-400 dark:border-slate-700",
                                  active.submitted && isCorrect && "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50",
                                  active.submitted && isChosen && !isCorrect && "border-rose-400 bg-rose-50 dark:bg-rose-950/50",
                                  active.submitted && !isChosen && !isCorrect && "border-slate-200 opacity-70 dark:border-slate-700",
                                )}
                              >
                                <span className="font-bold text-slate-400">{String.fromCharCode(65 + oi)}</span>
                                <span className="flex-1">{opt}</span>
                                {active.submitted && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Correct answer" />}
                                {active.submitted && isChosen && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-rose-600" aria-label="Your answer" />}
                              </button>
                            );
                          })}
                        </div>
                        {active.submitted && (
                          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                            <strong>{chosen === q.correctIndex ? "✓ Correct. " : chosen === null ? "Not answered. " : "✗ Not quite. "}</strong>
                            {q.explanation}
                            {q.sourceLabel && <span className="ms-1 text-xs font-semibold text-teal-700 dark:text-teal-400">({q.sourceLabel})</span>}
                          </div>
                        )}
                      </LangText>
                    </Card>
                  </li>
                );
              })}
            </ol>
          )}

          {active && !active.submitted && !loading && (
            <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                {answered} of {active.questions.length} answered
              </span>
              <Button onClick={submit} disabled={answered === 0}>
                Submit answers
              </Button>
            </div>
          )}

          {!active && !loading && !error && (
            <EmptyState icon={<Sparkles className="h-6 w-6" />} title="Ready when you are">
              Choose a difficulty and number of questions, then generate a quiz from <strong>{doc.name}</strong>.
              {docHistory.length > 0 && (
                <span className="mt-2 block">
                  Your last score on this document: {docHistory[docHistory.length - 1].score}/{docHistory[docHistory.length - 1].total}
                </span>
              )}
            </EmptyState>
          )}
        </>
      )}
    </>
  );
}
