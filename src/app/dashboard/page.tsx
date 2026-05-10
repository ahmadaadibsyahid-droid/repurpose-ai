"use client";

import { useState } from "react";
import Link from "next/link";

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

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white text-xs font-medium transition-all duration-150 border border-white/5 hover:border-white/10"
    >
      {copied ? (
        <>
          <svg className="w-3.5 h-3.5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-green-400">Copied!</span>
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copy
        </>
      )}
    </button>
  );
}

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

export default function DashboardPage() {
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

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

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

  return (
    <div className="min-h-screen" style={{ background: "#0f0f13" }}>
      {/* Nav */}
      <nav className="border-b border-white/5 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-white font-bold text-xl tracking-tight">
            Repurpose<span className="text-purple-500">AI</span>
          </Link>
          {results && (
            <button
              onClick={handleReset}
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              ← New Video
            </button>
          )}
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-12">
        {!results ? (
          /* Input Form */
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-10">
              <h1 className="text-4xl font-bold text-white mb-3">
                Repurpose a Video
              </h1>
              <p className="text-gray-400">
                Paste a YouTube URL and get 4 ready-to-publish content pieces instantly.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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

              {error && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </div>
              )}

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
                    Transcribing & Repurposing…
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Repurpose This Video
                  </>
                )}
              </button>
            </form>

            {/* Platform preview pills */}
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
        ) : (
          /* Results */
          <div>
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <p className="text-green-400 text-sm font-medium">Repurposing complete</p>
              </div>
              {videoTitle && (
                <h2 className="text-white font-bold text-2xl">
                  {videoTitle}
                </h2>
              )}
              <p className="text-gray-500 text-sm mt-1">
                4 content pieces ready to publish
              </p>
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

            <div className="mt-8 text-center">
              <button
                onClick={handleReset}
                className="px-6 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/8 text-gray-300 hover:text-white text-sm font-medium transition-all duration-200"
              >
                Repurpose Another Video
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
