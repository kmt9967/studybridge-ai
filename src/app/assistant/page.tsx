"use client";

import { useEffect, useRef, useState } from "react";
import { BookMarked, CheckCircle2, Globe2, HelpCircle, MessageCircleQuestion, Send, Trash2 } from "lucide-react";
import { AIBanner, Toolbar } from "@/components/Controls";
import { Button, ErrorBox, LangText, PageHeader, RichText } from "@/components/ui";
import { callApi } from "@/lib/api";
import { useActiveDoc, useChats, useSettings } from "@/lib/hooks";
import { selectContext } from "@/lib/retrieve";
import { now, uid } from "@/lib/store";
import type { AskResult, ChatMessage, Lang } from "@/lib/types";

const SUGGESTIONS: Record<Lang, string[]> = {
  en: ["Explain the main idea of this document simply.", "What are the most important terms I should remember?", "Give me an everyday example of this topic."],
  ur: ["اس دستاویز کا مرکزی خیال آسان الفاظ میں سمجھائیں۔", "مجھے کون سی اہم اصطلاحات یاد رکھنی چاہئیں؟", "اس موضوع کی روزمرہ زندگی سے ایک مثال دیں۔"],
  roman: ["Is document ka main idea asaan alfaaz mein samjhao.", "Mujhe kaun se important terms yaad rakhne chahiye?", "Is topic ki rozmarrah zindagi se ek misaal do."],
};

function GroundingBadge({ result }: { result: AskResult }) {
  if (result.grounding === "document")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
        <BookMarked className="h-3.5 w-3.5" aria-hidden /> From your document
      </span>
    );
  if (result.grounding === "general")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
        <Globe2 className="h-3.5 w-3.5" aria-hidden /> General explanation (not found in your document)
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
      <HelpCircle className="h-3.5 w-3.5" aria-hidden /> Not answered by this document
    </span>
  );
}

export default function AssistantPage() {
  const { doc } = useActiveDoc();
  const [settings] = useSettings();
  const [chats, setChats] = useChats();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQ, setLastQ] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const messages: ChatMessage[] = doc ? (chats[doc.id] ?? []) : [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, loading]);

  async function send(q: string) {
    if (!doc || !q.trim() || loading) return;
    const text = q.trim().slice(0, 1500);
    const userMsg: ChatMessage = { id: uid("m"), role: "user", text, lang: settings.lang, at: now() };
    const prior = messages;
    setChats((c) => ({ ...c, [doc.id]: [...prior, userMsg] }));
    setQuestion("");
    setError(null);
    setLastQ(text);
    setLoading(true);
    try {
      const recentUser = prior.filter((m) => m.role === "user").slice(-2).map((m) => m.text).join(" ");
      const chunks = selectContext(doc.chunks, `${text} ${recentUser}`);
      const result = await callApi<AskResult>("/api/ask", {
        question: text,
        lang: settings.lang,
        level: settings.level,
        docName: doc.name,
        chunks,
        history: prior.slice(-6).map((m) => ({ role: m.role, text: m.text.slice(0, 1500) })),
      });
      const aiMsg: ChatMessage = { id: uid("m"), role: "assistant", text: result.answer, lang: settings.lang, result, at: now() };
      setChats((c) => ({ ...c, [doc.id]: [...(c[doc.id] ?? []), aiMsg].slice(-60) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      // remove the unanswered question so retry does not duplicate it
      setChats((c) => ({ ...c, [doc.id]: (c[doc.id] ?? []).filter((m) => m.id !== userMsg.id) }));
      setQuestion(text);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Ask AI Tutor"
        subtitle="Ask anything about your document. Answers cite the page or section they come from, and say clearly when the document does not cover your question."
        icon={<MessageCircleQuestion className="h-5 w-5" />}
        actions={
          messages.length > 0 && doc ? (
            <Button variant="ghost" onClick={() => setChats((c) => ({ ...c, [doc.id]: [] }))}>
              <Trash2 className="h-4 w-4" aria-hidden /> Clear chat
            </Button>
          ) : null
        }
      />
      <AIBanner />
      <Toolbar />

      <div className="flex min-h-[28rem] flex-col rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/70 dark:bg-slate-900">
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6" aria-live="polite">
          {messages.length === 0 && !loading && (
            <div className="py-6 text-center">
              <p className="font-bold text-slate-900 dark:text-white">Ask your first question</p>
              <p className="mt-1 text-sm text-slate-500">Try one of these, or type your own in any of the three languages.</p>
              <div className="mx-auto mt-5 flex max-w-2xl flex-col gap-2">
                {SUGGESTIONS[settings.lang].map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    disabled={!doc}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-teal-950/40"
                  >
                    <LangText lang={settings.lang} as="span">
                      {s}
                    </LangText>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-br-md bg-teal-700 px-4 py-2.5 text-white">
                  <LangText lang={/[؀-ۿ]/.test(m.text) ? "ur" : "en"}>{m.text}</LangText>
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex">
                <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
                  {m.result && (
                    <div className="mb-2">
                      <GroundingBadge result={m.result} />
                    </div>
                  )}
                  <div className="text-[15px] leading-relaxed">
                    <RichText text={m.text} lang={m.lang} />
                  </div>
                  {m.result && m.result.citations.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Sources in your document</p>
                      {m.result.citations.map((c, i) => (
                        <figure key={i} className="rounded-lg bg-white px-3 py-2 text-sm dark:bg-slate-900">
                          <figcaption className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                            {c.label}
                            {c.verified && (
                              <span className="inline-flex items-center gap-0.5 font-medium text-emerald-700 dark:text-emerald-400" title="This quote was found word-for-word in your document">
                                <CheckCircle2 className="h-3 w-3" aria-hidden /> quote verified
                              </span>
                            )}
                          </figcaption>
                          <blockquote className="italic text-slate-600 dark:text-slate-400">“{c.quote}”</blockquote>
                        </figure>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ),
          )}
          {loading && (
            <div className="flex">
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/60">
                <span className="flex gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500" />
                </span>
                Reading your document and writing an answer… (free-tier AI can take 5–20 seconds)
              </div>
            </div>
          )}
          {error && <ErrorBox message={error} onRetry={lastQ ? () => send(lastQ) : undefined} />}
          <div ref={endRef} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(question);
          }}
          className="flex items-end gap-2 border-t border-slate-200 p-3 dark:border-slate-700"
        >
          <label htmlFor="q" className="sr-only">
            Your question
          </label>
          <textarea
            id="q"
            rows={2}
            value={question}
            maxLength={1500}
            dir="auto"
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(question);
              }
            }}
            placeholder={doc ? `Ask about “${doc.name.slice(0, 40)}”… (English, اردو or Roman Urdu)` : "Upload a document first"}
            disabled={!doc}
            className="min-h-[3rem] flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-[15px] focus:border-teal-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800"
          />
          <Button type="submit" loading={loading} disabled={!question.trim() || !doc} aria-label="Send question">
            <Send className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Ask</span>
          </Button>
        </form>
      </div>
    </>
  );
}
