export type Lang = "en" | "ur" | "roman";
export type Level = "beginner" | "intermediate" | "detailed";
export type Difficulty = "easy" | "medium" | "hard";
export type Intensity = "light" | "balanced" | "intensive";

export const LANG_LABEL: Record<Lang, string> = {
  en: "English",
  ur: "اردو (Urdu)",
  roman: "Roman Urdu",
};

export const LEVEL_LABEL: Record<Level, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  detailed: "Detailed",
};

/** A passage of a document with a human-readable location label (page / section). */
export interface Chunk {
  id: string; // e.g. "c12"
  label: string; // e.g. "Page 3" or "Section 2"
  text: string;
}

export interface StudyDoc {
  id: string;
  name: string;
  kind: "pdf" | "docx" | "txt" | "sample";
  size: number; // bytes of the original file
  addedAt: number;
  charCount: number;
  chunks: Chunk[];
  truncated?: boolean;
}

export interface Citation {
  chunkId: string;
  label: string;
  quote: string;
  verified: boolean; // quote was found verbatim (normalised) in the passage
}

export interface AskResult {
  answer: string;
  grounding: "document" | "general" | "not_found";
  citations: Citation[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  lang: Lang;
  result?: AskResult;
  at: number;
}

export interface SummaryResult {
  conciseSummary: string;
  detailedSummary: string;
  keyTakeaways: string[];
  definitions: { term: string; definition: string }[];
  topics: { title: string; points: string[] }[];
  revisionNotes: string[];
  coverage: number; // 0..1 share of the document text that was sent to the model
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceLabel?: string;
}

export interface QuizAttempt {
  id: string;
  docId: string;
  docName: string;
  at: number;
  score: number;
  total: number;
  difficulty: Difficulty;
  lang: Lang;
}

export interface Flashcard {
  front: string;
  back: string;
  sourceLabel?: string;
}

export type CardStatus = "known" | "review";

export interface PlanTask {
  id: string;
  title: string;
  minutes: number;
  type: "learn" | "practice" | "revise" | "rest";
  done: boolean;
}

export interface PlanDay {
  date: string; // YYYY-MM-DD
  focus: string;
  tasks: PlanTask[];
}

export interface StudyPlan {
  id: string;
  createdAt: number;
  examDate: string;
  hoursPerDay: number;
  intensity: Intensity;
  topics: string;
  overview: string;
  tips: string[];
  days: PlanDay[];
  lang: Lang;
}
