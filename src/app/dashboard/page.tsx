"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type Tab = "timecodes" | "repurpose";

/* ------------------------------------------------------------------ */
/* Shared UI bits                                                      */
/* ------------------------------------------------------------------ */

function CopyButton({
  text,
  label = "Copy",
  variant = "ghost",
}: {
  text: string;
  label?: string;
  variant?: "ghost" | "solid";
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const base =
    variant === "solid"
      ? "bg-purple-600 hover:bg-purple-500 text-white border-transparent"
      : "bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border-white/5 hover:border-white/10";

  return (
    <button
      onClick={handleCopy}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${base} text-xs font-medium transition-all duration-150 border`}
    >
      {copied ? (
        <>
          <svg className="w-3.5 h-3.5 text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          <span>Copied!</span>
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          {label}
        </>
      )}
    </button>
  );
}

function UrlInputForm({
  url,
  setUrl,
  onSubmit,
  loading,
  loadingLabel,
  submitLabel,
}: {
  url: string;
  setUrl: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
  loadingLabel: string;
  submitLabel: string;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="relative">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
        </div>
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          className="w-full pl-12 pr-4 py-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/60 focus:bg-white/8 transition-all duration-200 text-sm"
          disabled={loading}
        />
      </div>

      <button
        type="submit"
        disabled={loading || !url.trim()}
        className="w-full py-4 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-base transition-all duration-200 shadow-lg shadow-purple-900/30 hover:shadow-purple-800/50 flex items-center justify-center gap-3"
      >
        {loading ? (
          <>
            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            {loadingLabel}
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {submitLabel}
          </>
        )}
      </button>
    </form>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
      <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      {message}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Timecode Extractor (primary feature)                                */
/* ------------------------------------------------------------------ */

type Priority = "High" | "Medium" | "Low";

type Moment = {
  timestamp: string;
  seconds: number;
  title: string;
  priority: Priority;
};

type TimecodeResponse = {
  moments: Moment[];
  videoId: string;
  videoLengthSeconds: number;
  videoUrl: string;
};

const PRIORITY_STYLES: Record<Priority, { dot: string; chip: string; label: string }> = {
  High: {
    dot: "bg-pink-400",
    chip: "bg-pink-500/10 text-pink-300 border-pink-500/30",
    label: "High Priority",
  },
  Medium: {
    dot: "bg-amber-300",
    chip: "bg-amber-500/10 text-amber-200 border-amber-500/30",
    label: "Medium Priority",
  },
  Low: {
    dot: "bg-sky-300",
    chip: "bg-sky-500/10 text-sky-200 border-sky-500/30",
    label: "Low Priority",
  },
};

function youtubeUrlAtTimestamp(videoId: string, seconds: number) {
  return `https://www.youtube.com/watch?v=${videoId}&t=${seconds}s`;
}

function TimecodeExtractor() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<TimecodeResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError("");
    setData(null);

    try {
      const res = await fetch("/api/timecodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setData(null);
    setUrl("");
    setError("");
  };

  const copyAllText = useMemo(() => {
    if (!data) return "";
    return data.moments
      .map((m) => `${m.timestamp} - ${m.title}`)
      .join("\n");
  }, [data]);

  if (!data) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 text-xs font-medium mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            Built for video editors
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">
            Extract key moments with timestamps
          </h1>
          <p className="text-gray-400">
            Paste a YouTube URL. Claude reads the transcript and pulls out the most quotable, chapter-worthy moments — ready to copy into your editor.
          </p>
        </div>

        <UrlInputForm
          url={url}
          setUrl={setUrl}
          onSubmit={handleSubmit}
          loading={loading}
          loadingLabel="Reading transcript & finding moments…"
          submitLabel="Extract Timecodes"
        />

        {error && <div className="mt-4"><ErrorBanner message={error} /></div>}

        <div className="mt-8 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
            <p className="text-2xl mb-1">⏱️</p>
            <p className="text-gray-400 text-xs">HH:MM:SS timestamps</p>
          </div>
          <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
            <p className="text-2xl mb-1">🎯</p>
            <p className="text-gray-400 text-xs">Priority-ranked moments</p>
          </div>
          <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
            <p className="text-2xl mb-1">📋</p>
            <p className="text-gray-400 text-xs">One-click copy all</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <p className="text-green-400 text-sm font-medium">
              {data.moments.length} key moments extracted
            </p>
          </div>
          <h2 className="text-white font-bold text-2xl">
            <a
              href={data.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-purple-300 transition-colors"
            >
              Video ID: {data.videoId} ↗
            </a>
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Click any timestamp to jump straight to that moment on YouTube.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <CopyButton text={copyAllText} label="Copy All Timestamps" variant="solid" />
          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/8 text-gray-300 hover:text-white text-xs font-medium transition-all"
          >
            New Video
          </button>
        </div>
      </div>

      <ul className="space-y-2">
        {data.moments.map((m, idx) => {
          const style = PRIORITY_STYLES[m.priority];
          return (
            <li
              key={`${m.timestamp}-${idx}`}
              className="group flex items-center gap-4 rounded-xl border border-white/8 bg-white/[0.03] hover:bg-white/[0.06] hover:border-purple-500/30 transition-all p-4"
            >
              <a
                href={youtubeUrlAtTimestamp(data.videoId, m.seconds)}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-purple-300 hover:text-purple-200 text-sm tabular-nums w-[88px] shrink-0"
              >
                {m.timestamp}
              </a>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium leading-snug">{m.title}</p>
              </div>
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${style.chip} text-[11px] font-medium whitespace-nowrap`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                {style.label}
              </span>
              <CopyButton text={`${m.timestamp} - ${m.title}`} label="Copy" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Content Repurposer (secondary feature, preserved)                   */
/* ------------------------------------------------------------------ */

type Results = {
  tiktok: string;
  linkedin: string;
  twitter: string;
  newsletter: string;
};

type Platform = keyof Results;

const PLATFORMS: { key: Platform; label: string; icon: string; charLimit: string; color: string }[] = [
  { key: "tiktok", label: "TikTok Caption", icon: "🎵", charLimit: "~150 chars", color: "from-pink-500/20 to-rose-500/20" },
  { key: "linkedin", label: "LinkedIn Post", icon: "💼", charLimit: "~1200 chars", color: "from-blue-500/20 to-cyan-500/20" },
  { key: "twitter", label: "Twitter/X Thread", icon: "🐦", charLimit: "5 tweets", color: "from-sky-500/20 to-blue-500/20" },
  { key: "newsletter", label: "Newsletter Summary", icon: "📧", charLimit: "~200 words", color: "from-purple-500/20 to-violet-500/20" },
];

function ResultCard({ platform, content }: { platform: typeof PLATFORMS[number]; content: string }) {
  return (
    <div className={`rounded-2xl border border-white/8 bg-gradient-to-br ${platform.color} p-0.5`}>
      <div className="rounded-[14px] bg-[#0f0f13] p-5 h-full">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">{platform.icon}</span>
            <div>
              <p className="text-white font-semibold text-sm">{platform.label}</p>
              <p className="text-gray-500 text-xs">{platform.charLimit}</p>
            </div>
          </div>
          <CopyButton text={content} />
        </div>
        <div className="mt-3 border-t border-white/5 pt-3">
          <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
        </div>
      </div>
    </div>
  );
}

function ContentRepurposer() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [videoTitle, setVideoTitle] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError("");
    setResults(null);
    setVideoTitle("");

    try {
      const res = await fetch("/api/repurpose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");

      setResults(data.results);
      setVideoTitle(data.videoTitle || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResults(null);
    setUrl("");
    setError("");
    setVideoTitle("");
  };

  if (!results) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-white mb-3">
            Repurpose a Video
          </h2>
          <p className="text-gray-400">
            Paste a YouTube URL and get 4 ready-to-publish content pieces instantly.
          </p>
        </div>

        <UrlInputForm
          url={url}
          setUrl={setUrl}
          onSubmit={handleSubmit}
          loading={loading}
          loadingLabel="Transcribing & Repurposing…"
          submitLabel="Repurpose This Video"
        />

        {error && <div className="mt-4"><ErrorBanner message={error} /></div>}

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {PLATFORMS.map((p) => (
            <span
              key={p.key}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 text-gray-400 text-xs"
            >
              {p.icon} {p.label}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <p className="text-green-400 text-sm font-medium">Repurposing complete</p>
          </div>
          {videoTitle && (
            <h2 className="text-white font-bold text-2xl">{videoTitle}</h2>
          )}
          <p className="text-gray-500 text-sm mt-1">4 content pieces ready to publish</p>
        </div>
        <button
          onClick={handleReset}
          className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/8 text-gray-300 hover:text-white text-xs font-medium transition-all"
        >
          New Video
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {PLATFORMS.map((platform) => (
          <ResultCard
            key={platform.key}
            platform={platform}
            content={results[platform.key]}
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page shell with tab switcher                                        */
/* ------------------------------------------------------------------ */

export default function DashboardPage() {
  const [tab, setTab] = useState<Tab>("timecodes");

  return (
    <div className="min-h-screen" style={{ background: "#0f0f13" }}>
      {/* Nav */}
      <nav className="border-b border-white/5 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-white font-bold text-xl tracking-tight">
            Repurpose<span className="text-purple-500">AI</span>
          </Link>
          <Link
            href="/"
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            ← Home
          </Link>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 pt-8">
        <div className="inline-flex p-1 rounded-xl border border-white/8 bg-white/[0.03]">
          <button
            onClick={() => setTab("timecodes")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === "timecodes"
                ? "bg-purple-600 text-white shadow-md shadow-purple-900/40"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <span>⏱️</span> Timecode Extractor
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${tab === "timecodes" ? "bg-white/20" : "bg-purple-500/20 text-purple-300"}`}>
              NEW
            </span>
          </button>
          <button
            onClick={() => setTab("repurpose")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === "repurpose"
                ? "bg-purple-600 text-white shadow-md shadow-purple-900/40"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <span>♻️</span> Content Repurposer
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10">
        {tab === "timecodes" ? <TimecodeExtractor /> : <ContentRepurposer />}
      </div>
    </div>
  );
}
