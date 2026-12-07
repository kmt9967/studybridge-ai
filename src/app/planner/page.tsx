"use client";

import clsx from "clsx";
import { useState } from "react";
import { CalendarCheck, Plus, Sparkles, Trash2 } from "lucide-react";
import { AIBanner, LangPicker } from "@/components/Controls";
import { Button, Card, ErrorBox, LangText, PageHeader, Segmented, Skeleton } from "@/components/ui";
import { callApi } from "@/lib/api";
import { useActiveDoc, usePlan, useSettings, useSummaries } from "@/lib/hooks";
import { now, uid, useLocalDate } from "@/lib/store";
import type { Intensity, PlanTask, StudyPlan } from "@/lib/types";

const TYPE_STYLE: Record<PlanTask["type"], string> = {
  learn: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  practice: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  revise: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  rest: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
};

export default function PlannerPage() {
  const { doc } = useActiveDoc();
  const [summaries] = useSummaries();
  const [settings] = useSettings();
  const [plan, setPlan] = usePlan();
  const today = useLocalDate();
  const tomorrow = useLocalDate(1);
  const inTwoWeeks = useLocalDate(14);
  // Form fields default to the saved plan's settings (so they survive a reload) until the user edits them.
  const [examDateInput, setExamDate] = useState("");
  const savedExam = plan?.examDate && tomorrow && plan.examDate >= tomorrow ? plan.examDate : "";
  const examDate = examDateInput || savedExam || inTwoWeeks;
  const [hoursInput, setHours] = useState<number | null>(null);
  const hours = hoursInput ?? plan?.hoursPerDay ?? 2;
  const [intensityInput, setIntensity] = useState<Intensity | null>(null);
  const intensity = intensityInput ?? plan?.intensity ?? "balanced";
  const [topicsInput, setTopics] = useState<string | null>(null);
  const topics = topicsInput ?? plan?.topics ?? "";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function fillFromDoc() {
    if (!doc) return;
    const s = summaries[doc.id]?.result;
    const fromSummary = s?.topics.map((t) => t.title).join("\n");
    const fromLabels = [...new Set(doc.chunks.map((c) => c.text.split("\n").find((l) => l.trim().length > 3)?.slice(0, 80) ?? ""))].slice(0, 10).join("\n");
    setTopics(`${doc.name}\n${fromSummary || fromLabels}`.slice(0, 1800));
  }

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const result = await callApi<Omit<StudyPlan, "id" | "createdAt" | "lang">>("/api/plan", {
        lang: settings.lang,
        today,
        examDate,
        hoursPerDay: hours,
        intensity,
        topics,
      });
      setPlan({ ...result, id: uid("p"), createdAt: now(), lang: settings.lang });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const updateTask = (date: string, id: string, patch: Partial<PlanTask> | null) =>
    plan &&
    setPlan({
      ...plan,
      days: plan.days.map((d) =>
        d.date !== date ? d : { ...d, tasks: patch === null ? d.tasks.filter((t) => t.id !== id) : d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) },
      ),
    });
  const addTask = (date: string) =>
    plan &&
    setPlan({
      ...plan,
      days: plan.days.map((d) => (d.date !== date ? d : { ...d, tasks: [...d.tasks, { id: uid("t"), title: "New task", minutes: 30, type: "learn", done: false }] })),
    });

  const valid = Boolean(today) && topics.trim().length >= 2 && examDate > today;
  const allTasks = plan?.days.flatMap((d) => d.tasks) ?? [];
  const done = allTasks.filter((t) => t.done).length;

  return (
    <>
      <PageHeader
        title="Study Planner"
        subtitle="Tell us your exam date, daily study time and topics. You get an editable day-by-day plan with spaced revision."
        icon={<CalendarCheck className="h-5 w-5" />}
      />
      <AIBanner />

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Exam date</span>
            <input
              type="date"
              min={tomorrow}
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Study time per day: {hours} {hours === 1 ? "hour" : "hours"}</span>
            <input type="range" min={0.5} max={8} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-teal-700" />
          </label>
          <div className="md:col-span-2">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="topics" className="text-sm font-semibold">
                Subjects or topics (one per line)
              </label>
              {doc && (
                <button onClick={fillFromDoc} className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">
                  Fill from current document
                </button>
              )}
            </div>
            <textarea
              id="topics"
              rows={4}
              maxLength={2000}
              dir="auto"
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              placeholder={"Biology: photosynthesis, respiration\nChemistry: acids and bases\nPhysics: motion"}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800"
            />
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-semibold">Intensity</span>
            <Segmented<Intensity>
              label="Intensity"
              value={intensity}
              onChange={setIntensity}
              options={[
                { value: "light", label: "Light" },
                { value: "balanced", label: "Balanced" },
                { value: "intensive", label: "Intensive" },
              ]}
            />
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-semibold">Plan language</span>
            <LangPicker showLevel={false} />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button onClick={generate} loading={loading} disabled={!valid}>
            <Sparkles className="h-4 w-4" aria-hidden /> {plan ? "Create a new plan" : "Create my plan"}
          </Button>
          {!valid && <span className="text-xs text-slate-500">Add at least one topic and choose a future exam date.</span>}
          <span className="text-xs text-slate-500">Plans cover up to 21 days. Creating a new plan replaces the current one.</span>
        </div>
      </Card>

      {error && (
        <div className="mb-6">
          <ErrorBox message={error} onRetry={generate} />
        </div>
      )}
      {loading && (
        <Card className="mb-6">
          <Skeleton lines={8} />
        </Card>
      )}

      {plan && !loading && (
        <>
          <Card className="mb-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-slate-900 dark:text-white">Your plan until {new Date(plan.examDate + "T00:00:00").toLocaleDateString(undefined, { dateStyle: "long" })}</h2>
                <LangText lang={plan.lang} className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                  {plan.overview}
                </LangText>
                {plan.tips.length > 0 && (
                  <LangText lang={plan.lang} className="mt-3">
                    <ul className="list-disc space-y-1 ps-5 text-sm text-slate-600 dark:text-slate-400">
                      {plan.tips.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </LangText>
                )}
              </div>
              <div className="text-right">
                <p className="text-3xl font-extrabold text-teal-700 dark:text-teal-400">{allTasks.length ? Math.round((done / allTasks.length) * 100) : 0}%</p>
                <p className="text-xs text-slate-500">
                  {done}/{allTasks.length} tasks done
                </p>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plan.days.map((d) => {
              const mins = d.tasks.reduce((n, t) => n + t.minutes, 0);
              const isToday = d.date === today;
              return (
                <Card key={d.date} className={clsx("p-4", isToday && "ring-2 ring-teal-500")}>
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white">
                      {new Date(d.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}
                      {isToday && <span className="ms-2 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Today</span>}
                    </h3>
                    <span className="text-xs text-slate-500">{Math.round((mins / 60) * 10) / 10} h</span>
                  </div>
                  <LangText lang={plan.lang} className="mb-3 text-sm font-medium text-teal-800 dark:text-teal-300">
                    {d.focus}
                  </LangText>
                  <ul className="space-y-2">
                    {d.tasks.map((t) => (
                      <li key={t.id} className="group flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={(e) => updateTask(d.date, t.id, { done: e.target.checked })}
                          className="mt-1.5 h-4 w-4 shrink-0 accent-teal-700"
                          aria-label={`Mark "${t.title}" done`}
                        />
                        <div className="min-w-0 flex-1">
                          <input
                            value={t.title}
                            dir="auto"
                            onChange={(e) => updateTask(d.date, t.id, { title: e.target.value.slice(0, 200) })}
                            className={clsx(
                              "w-full rounded-md bg-transparent px-1 py-0.5 text-sm hover:bg-slate-50 focus:bg-slate-50 focus:outline-none dark:hover:bg-slate-800 dark:focus:bg-slate-800",
                              t.done && "text-slate-400 line-through",
                              plan.lang === "ur" && "font-urdu",
                            )}
                            aria-label="Task title"
                          />
                          <div className="mt-0.5 flex items-center gap-2 px-1">
                            <select
                              value={t.type}
                              onChange={(e) => updateTask(d.date, t.id, { type: e.target.value as PlanTask["type"] })}
                              className={clsx("rounded-md px-1.5 py-0.5 text-[11px] font-semibold", TYPE_STYLE[t.type])}
                              aria-label="Task type"
                            >
                              <option value="learn">learn</option>
                              <option value="practice">practice</option>
                              <option value="revise">revise</option>
                              <option value="rest">rest</option>
                            </select>
                            <input
                              type="number"
                              min={5}
                              max={240}
                              step={5}
                              value={t.minutes}
                              onChange={(e) => updateTask(d.date, t.id, { minutes: Math.max(5, Math.min(240, Number(e.target.value) || 5)) })}
                              className="w-14 rounded-md bg-transparent px-1 text-xs text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                              aria-label="Minutes"
                            />
                            <span className="text-xs text-slate-500">min</span>
                            <button
                              onClick={() => updateTask(d.date, t.id, null)}
                              className="ms-auto text-slate-400 opacity-60 hover:text-rose-600 group-hover:opacity-100"
                              aria-label={`Delete "${t.title}"`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <button onClick={() => addTask(d.date)} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">
                    <Plus className="h-3.5 w-3.5" aria-hidden /> Add task
                  </button>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
