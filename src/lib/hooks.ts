"use client";

import { useEffect, useMemo, useState } from "react";
import { buildSampleDoc } from "./sample";
import { useStore } from "./store";
import type { CardStatus, ChatMessage, Flashcard, Lang, Level, QuizAttempt, QuizQuestion, StudyDoc, StudyPlan, SummaryResult } from "./types";

const SAMPLE = buildSampleDoc();
const EMPTY_DOCS: StudyDoc[] = [];

export function useDocs() {
  const [docs, setDocs] = useStore<StudyDoc[]>("docs", EMPTY_DOCS);
  const [sampleHidden, setSampleHidden] = useStore<boolean>("sampleHidden", false);
  const all = useMemo(() => (sampleHidden ? docs : [SAMPLE, ...docs]), [docs, sampleHidden]);
  return { docs: all, userDocs: docs, setDocs, sampleHidden, setSampleHidden };
}

/** The document the learner is currently studying (shared across pages). */
export function useActiveDoc() {
  const { docs } = useDocs();
  const [activeId, setActiveId] = useStore<string>("activeDoc", SAMPLE.id);
  const doc = docs.find((d) => d.id === activeId) ?? docs[0] ?? null;
  return { doc, docs, setActiveId };
}

export interface Settings {
  lang: Lang;
  level: Level;
}
const DEFAULT_SETTINGS: Settings = { lang: "en", level: "beginner" };
export function useSettings() {
  return useStore<Settings>("settings", DEFAULT_SETTINGS);
}

const EMPTY_ATTEMPTS: QuizAttempt[] = [];
export function useQuizHistory() {
  return useStore<QuizAttempt[]>("quizHistory", EMPTY_ATTEMPTS);
}

const EMPTY_MISTAKES: Record<string, QuizQuestion[]> = {};
/** Questions answered incorrectly, per document — powers "Review my mistakes". */
export function useMistakes() {
  return useStore<Record<string, QuizQuestion[]>>("mistakes", EMPTY_MISTAKES);
}

export interface SavedSummary {
  docId: string;
  lang: Lang;
  level: Level;
  at: number;
  result: SummaryResult;
}
const EMPTY_SUMMARIES: Record<string, SavedSummary> = {};
export function useSummaries() {
  return useStore<Record<string, SavedSummary>>("summaries", EMPTY_SUMMARIES);
}

export interface Deck {
  docId: string;
  lang: Lang;
  at: number;
  cards: Flashcard[];
  status: Record<number, CardStatus>;
  index: number;
}
const EMPTY_DECKS: Record<string, Deck> = {};
export function useDecks() {
  return useStore<Record<string, Deck>>("decks", EMPTY_DECKS);
}

const EMPTY_CHATS: Record<string, ChatMessage[]> = {};
export function useChats() {
  return useStore<Record<string, ChatMessage[]>>("chats", EMPTY_CHATS);
}

export function usePlan() {
  return useStore<StudyPlan | null>("plan", null);
}

export interface AIStatus {
  aiConfigured: boolean;
  provider: string;
  model: string;
}
let statusPromise: Promise<AIStatus | null> | null = null;
export function useAIStatus() {
  const [status, setStatus] = useState<AIStatus | null | undefined>(undefined);
  useEffect(() => {
    statusPromise ??= fetch("/api/status", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<AIStatus>) : null))
      .catch(() => null);
    let alive = true;
    statusPromise.then((s) => alive && setStatus(s));
    return () => {
      alive = false;
    };
  }, []);
  return status;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
