"use client";

import Link from "next/link";
import { FileText, Languages } from "lucide-react";
import { useActiveDoc, useAIStatus, useSettings } from "@/lib/hooks";
import { LANG_LABEL, LEVEL_LABEL, type Lang, type Level } from "@/lib/types";
import { Segmented } from "./ui";

export function DocSelect() {
  const { doc, docs, setActiveId } = useActiveDoc();
  if (!docs.length) {
    return (
      <Link href="/documents" className="text-sm font-semibold text-teal-700 underline dark:text-teal-300">
        Upload a document first
      </Link>
    );
  }
  return (
    <label className="flex min-w-0 items-center gap-2 text-sm">
      <FileText className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
      <span className="sr-only">Study document</span>
      <select
        value={doc?.id ?? ""}
        onChange={(e) => setActiveId(e.target.value)}
        className="min-w-0 max-w-[22rem] truncate rounded-xl border border-slate-300 bg-white px-3 py-2 font-medium text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
      >
        {docs.map((d) => (
          <option key={d.id} value={d.id}>
            {d.kind === "sample" ? "★ Sample: " : ""}
            {d.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function LangPicker({ showLevel = true }: { showLevel?: boolean }) {
  const [settings, setSettings] = useSettings();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Languages className="h-4 w-4 text-slate-500" aria-hidden />
      <Segmented<Lang>
        label="Explanation language"
        value={settings.lang}
        onChange={(lang) => setSettings({ ...settings, lang })}
        options={(Object.keys(LANG_LABEL) as Lang[]).map((v) => ({ value: v, label: v === "ur" ? <span lang="ur" className="font-urdu text-[15px] leading-none">اردو</span> : LANG_LABEL[v] }))}
      />
      {showLevel && (
        <Segmented<Level>
          label="Explanation level"
          value={settings.level}
          onChange={(level) => setSettings({ ...settings, level })}
          options={(Object.keys(LEVEL_LABEL) as Level[]).map((v) => ({ value: v, label: LEVEL_LABEL[v] }))}
        />
      )}
    </div>
  );
}

export function Toolbar({ showLevel = true }: { showLevel?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/70 p-3 backdrop-blur sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-slate-700/70 dark:bg-slate-900/70">
      <DocSelect />
      <LangPicker showLevel={showLevel} />
    </div>
  );
}

export function AIBanner() {
  const status = useAIStatus();
  if (status === undefined || status?.aiConfigured) return null;
  return (
    <div role="status" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
      <strong>Live AI is not configured on this server.</strong> Document upload, flashcard study and saved results still work, but
      AI features will show an error until a <code>GEMINI_API_KEY</code> is set. No demo or fake answers are shown.
    </div>
  );
}
