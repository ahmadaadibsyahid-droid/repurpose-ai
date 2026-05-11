import Link from "next/link";

const features = [
  {
    icon: "⏱️",
    title: "Pinpoint Key Moments",
    description:
      "Claude reads the full transcript and surfaces the most quotable, chapter-worthy moments — each tagged High, Medium, or Low priority.",
  },
  {
    icon: "🎬",
    title: "Built for Video Editors",
    description:
      "Get clean HH:MM:SS timestamps you can drop straight into Premiere, DaVinci, CapCut, or your YouTube chapters.",
  },
  {
    icon: "📋",
    title: "Copy All in One Click",
    description:
      "Grab every timestamp at once or copy them individually. No reformatting, no spreadsheets, no scrubbing.",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen flex flex-col" style={{ background: "#0f0f13" }}>
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto w-full">
        <span className="text-white font-bold text-xl tracking-tight">
          Repurpose<span className="text-purple-500">AI</span>
        </span>
        <Link
          href="/dashboard"
          className="text-sm text-gray-400 hover:text-white transition-colors"
        >
          Open Dashboard →
        </Link>
      </nav>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-400 text-sm font-medium mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
          Powered by Claude AI
        </div>

        <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-white leading-tight max-w-4xl text-balance">
          Find the{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
            key moments
          </span>{" "}
          in any{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
            YouTube video
          </span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-gray-400 max-w-2xl leading-relaxed">
          Paste any YouTube link. Get every important moment with{" "}
          <span className="text-white font-semibold">HH:MM:SS</span> timestamps,
          priority-ranked and ready to drop into your editor.
        </p>

        {/* Sample preview */}
        <div className="mt-10 w-full max-w-xl rounded-2xl border border-white/8 bg-white/[0.03] p-5 text-left">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-wider text-gray-500">Sample output</span>
            <span className="text-xs text-gray-600">3 of 12 moments</span>
          </div>
          <ul className="space-y-2 font-mono text-sm">
            <li className="flex items-center gap-3">
              <span className="text-purple-300 tabular-nums">00:00:00</span>
              <span className="text-gray-200 flex-1">Introduction</span>
              <span className="text-[10px] text-pink-300 bg-pink-500/10 border border-pink-500/30 px-2 py-0.5 rounded-full">High</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-purple-300 tabular-nums">00:02:34</span>
              <span className="text-gray-200 flex-1">Key point explained</span>
              <span className="text-[10px] text-pink-300 bg-pink-500/10 border border-pink-500/30 px-2 py-0.5 rounded-full">High</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-purple-300 tabular-nums">00:05:12</span>
              <span className="text-gray-200 flex-1">Example shown</span>
              <span className="text-[10px] text-amber-200 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">Medium</span>
            </li>
          </ul>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
          <Link
            href="/dashboard"
            className="px-8 py-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-lg transition-all duration-200 shadow-lg shadow-purple-900/40 hover:shadow-purple-800/60 hover:-translate-y-0.5 active:translate-y-0"
          >
            Extract Timecodes — Free
          </Link>
          <span className="text-gray-600 text-sm">No account needed</span>
        </div>

        <p className="mt-8 text-gray-600 text-sm">
          Also includes a Content Repurposer for TikTok, LinkedIn, Twitter/X &amp; newsletters
        </p>
      </section>

      {/* Feature Cards */}
      <section className="px-6 pb-24 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-white/5 bg-white/[0.03] p-6 flex flex-col gap-4 hover:border-purple-500/30 hover:bg-purple-500/5 transition-all duration-300"
            >
              <div className="text-3xl">{f.icon}</div>
              <h3 className="text-white font-semibold text-lg">{f.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Secondary feature strip */}
      <section className="border-t border-white/5 py-16 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-xs uppercase tracking-wider text-purple-400 mb-3">Bonus</p>
          <h2 className="text-3xl font-bold text-white mb-4">
            Need to repurpose the video too?
          </h2>
          <p className="text-gray-400 mb-8">
            The dashboard also turns one video into TikTok captions, LinkedIn posts,
            Twitter threads and newsletter summaries — all in one click.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-8 py-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-lg transition-all duration-200 shadow-lg shadow-purple-900/40 hover:shadow-purple-800/60 hover:-translate-y-0.5"
          >
            Open the Dashboard
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6 px-6 text-center text-gray-600 text-sm">
        © {new Date().getFullYear()} RepurposeAI. Built with Claude AI.
      </footer>
    </main>
  );
}
