import { useId } from "react";

/** StudyBridge AI mark: an open book whose pages form a bridge arch, with a spark of AI. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  // Unique gradient id per instance: a shared id breaks when the first copy is inside a hidden (display:none) sidebar.
  const gid = `sbg-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0d9488" />
          <stop offset="1" stopColor="#115e59" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill={`url(#${gid})`} />
      {/* bridge arch / book spine */}
      <path d="M8 33 C 14 19, 34 19, 40 33" fill="none" stroke="#fef3c7" strokeWidth="3.2" strokeLinecap="round" />
      {/* deck / pages */}
      <path d="M7 34 H41" stroke="#fef3c7" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M16 34 V27.5 M24 34 V24.5 M32 34 V27.5" stroke="#fef3c7" strokeWidth="2.4" strokeLinecap="round" />
      {/* spark */}
      <path d="M35 9 l1.6 3.6 3.6 1.6 -3.6 1.6 -1.6 3.6 -1.6 -3.6 -3.6 -1.6 3.6 -1.6z" fill="#fbbf24" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-tight">
        <span className="block text-[15px] font-extrabold tracking-[-0.01em] text-slate-900 dark:text-white">StudyBridge AI</span>
        <span className="block text-[11px] font-medium text-teal-700 dark:text-teal-300">Learn without language barriers</span>
      </span>
    </span>
  );
}
