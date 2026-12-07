"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Download, Layers, PartyPopper, RefreshCw, RotateCcw, Sparkles, Star } from "lucide-react";
import { AIBanner, Toolbar } from "@/components/Controls";
import { Button, Card, EmptyState, ErrorBox, LangText, PageHeader, Skeleton } from "@/components/ui";
import { callApi } from "@/lib/api";
import { useActiveDoc, useDecks, useSettings, type Deck } from "@/lib/hooks";
import { sampleContext } from "@/lib/retrieve";
import { now } from "@/lib/store";
import type { CardStatus, Flashcard } from "@/lib/types";

export default function FlashcardsPage() {
  const { doc } = useActiveDoc();
  const [settings] = useSettings();
  const [decks, setDecks] = useDecks();
  const [count, setCount] = useState(10);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onlyReview, setOnlyReview] = useState(false);
  const deck = doc ? decks[doc.id] : undefined;

  const order = deck ? deck.cards.map((_, i) => i).filter((i) => !onlyReview || deck.status[i] !== "known") : [];
  const pos = deck ? Math.max(0, order.indexOf(deck.index)) : 0;
  const cardIdx = order[pos] ?? 0;
  const card = deck?.cards[cardIdx];
  const known = deck ? Object.values(deck.status).filter((s) => s === "known").length : 0;
  const review = deck ? Object.values(deck.status).filter((s) => s === "review").length : 0;
  const complete = deck && deck.cards.length > 0 && Object.keys(deck.status).length === deck.cards.length;

  const save = (patch: Partial<Deck>) => doc && deck && setDecks((d) => ({ ...d, [doc.id]: { ...deck, ...patch } }));

  const go = (delta: number) => {
    if (!deck || !order.length) return;
    const next = order[(pos + delta + order.length) % order.length];
    setFlipped(false);
    save({ index: next });
  };

  const mark = (s: CardStatus) => {
    if (!deck) return;
    const status = { ...deck.status, [cardIdx]: s };
    // move to the next card that has no status yet (or simply the next card)
    const nextUnseen = order.find((i, k) => k > pos && status[i] === undefined) ?? order.find((i) => status[i] === undefined);
    setFlipped(false);
    save({ status, index: nextUnseen ?? cardIdx });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "SELECT") return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && card) {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function generate() {
    if (!doc) return;
    setLoading(true);
    setError(null);
    try {
      const { chunks } = sampleContext(doc.chunks);
      const { cards } = await callApi<{ cards: Flashcard[] }>("/api/flashcards", { lang: settings.lang, count, docName: doc.name, chunks });
      setDecks((d) => ({ ...d, [doc.id]: { docId: doc.id, lang: settings.lang, at: now(), cards, status: {}, index: 0 } }));
      setFlipped(false);
      setOnlyReview(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function exportCsv() {
    if (!deck || !doc) return;
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const rows = ["Front,Back,Status", ...deck.cards.map((c, i) => [esc(c.front), esc(c.back), deck.status[i] ?? ""].join(","))];
    const blob = new Blob(["﻿" + rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${doc.name.replace(/\.[^.]+$/, "")}-flashcards.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <PageHeader
        title="Flashcards"
        subtitle="Flip each card, then mark it as known or for review. Your progress is saved in this browser. Keyboard: Space flips, ← → move between cards."
        icon={<Layers className="h-5 w-5" />}
        actions={
          deck ? (
            <Button variant="secondary" onClick={exportCsv}>
              <Download className="h-4 w-4" aria-hidden /> Download CSV
            </Button>
          ) : null
        }
      />
      <AIBanner />
      <Toolbar showLevel={false} />

      {!doc ? (
        <EmptyState icon={<Layers className="h-6 w-6" />} title="No document selected">
          Upload or choose a document first.
        </EmptyState>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              aria-label="Number of flashcards"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
            >
              {[6, 10, 15, 20].map((n) => (
                <option key={n} value={n}>
                  {n} cards
                </option>
              ))}
            </select>
            <Button onClick={generate} loading={loading}>
              {deck ? <RefreshCw className="h-4 w-4" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
              {deck ? "Generate a new deck" : "Generate flashcards"}
            </Button>
            {deck && review > 0 && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={onlyReview} onChange={(e) => setOnlyReview(e.target.checked)} className="h-4 w-4 accent-teal-700" />
                Only cards that are not known yet
              </label>
            )}
          </div>

          {error && (
            <div className="mb-6">
              <ErrorBox message={error} onRetry={generate} />
            </div>
          )}
          {loading && (
            <Card>
              <Skeleton lines={5} />
            </Card>
          )}

          {!deck && !loading && !error && (
            <EmptyState icon={<Sparkles className="h-6 w-6" />} title="No flashcards yet">
              Generate a deck from <strong>{doc.name}</strong>.
            </EmptyState>
          )}

          {deck && !loading && (
            <div className="mx-auto max-w-2xl">
              {/* progress */}
              <div className="mb-4">
                <div className="mb-1.5 flex justify-between text-sm text-slate-600 dark:text-slate-400">
                  <span>
                    Card {order.length ? pos + 1 : 0} of {order.length}
                    {onlyReview && " (not known yet)"}
                  </span>
                  <span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">{known} known</span> ·{" "}
                    <span className="font-semibold text-amber-700 dark:text-amber-400">{review} to review</span>
                  </span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuenow={known} aria-valuemin={0} aria-valuemax={deck.cards.length} aria-label="Cards known">
                  <div className="bg-emerald-500 transition-all" style={{ width: `${(known / deck.cards.length) * 100}%` }} />
                  <div className="bg-amber-400 transition-all" style={{ width: `${(review / deck.cards.length) * 100}%` }} />
                </div>
              </div>

              {complete && (
                <Card className="mb-4 flex items-center gap-3 border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40">
                  <PartyPopper className="h-6 w-6 text-emerald-600" aria-hidden />
                  <div className="flex-1 text-sm">
                    <p className="font-bold text-emerald-900 dark:text-emerald-200">Study session complete!</p>
                    <p className="text-emerald-800 dark:text-emerald-300">
                      You know {known} of {deck.cards.length} cards.{review > 0 ? " Turn on “not known yet” to practise the rest." : ""}
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => save({ status: {}, index: 0 })}>
                    <RotateCcw className="h-4 w-4" aria-hidden /> Restart
                  </Button>
                </Card>
              )}

              {card ? (
                <>
                  <div className="flip-scene">
                    <button
                      onClick={() => setFlipped((f) => !f)}
                      className={clsx("flip-card relative block h-72 w-full text-left sm:h-80", flipped && "flipped")}
                      aria-label={flipped ? "Show question" : "Show answer"}
                      data-testid="flashcard"
                    >
                      <div className="flip-face absolute inset-0 flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-700 dark:bg-slate-900">
                        <span className="text-xs font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400">Question</span>
                        <div className="flex flex-1 items-center justify-center text-center">
                          <LangText lang={deck.lang} className="text-xl font-bold text-slate-900 dark:text-white">
                            {card.front}
                          </LangText>
                        </div>
                        <span className="text-center text-xs text-slate-400">Tap to flip</span>
                      </div>
                      <div className="flip-face flip-back absolute inset-0 flex flex-col rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white p-6 shadow-md dark:border-teal-900 dark:from-teal-950 dark:to-slate-900">
                        <span className="text-xs font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400">Answer</span>
                        <div className="flex flex-1 items-center justify-center overflow-y-auto text-center">
                          <LangText lang={deck.lang} className="text-lg text-slate-800 dark:text-slate-100">
                            {card.back}
                          </LangText>
                        </div>
                        {card.sourceLabel && <span className="text-center text-xs text-slate-500">Source: {card.sourceLabel}</span>}
                      </div>
                    </button>
                  </div>
                  <div className="mt-2 text-center text-xs text-slate-500">
                    {deck.status[cardIdx] === "known" && "✓ Marked as known"}
                    {deck.status[cardIdx] === "review" && "★ Marked for review"}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <Button variant="secondary" onClick={() => go(-1)} aria-label="Previous card">
                      <ChevronLeft className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Previous</span>
                    </Button>
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={() => mark("review")} className="border-amber-300 text-amber-800 dark:text-amber-300">
                        <Star className="h-4 w-4" aria-hidden /> Review later
                      </Button>
                      <Button onClick={() => mark("known")} className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600">
                        <Check className="h-4 w-4" aria-hidden /> I know this
                      </Button>
                    </div>
                    <Button variant="secondary" onClick={() => go(1)} aria-label="Next card">
                      <span className="hidden sm:inline">Next</span> <ChevronRight className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                </>
              ) : (
                <EmptyState icon={<Check className="h-6 w-6" />} title="All cards known">
                  Untick “not known yet” to see the whole deck again.
                </EmptyState>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
