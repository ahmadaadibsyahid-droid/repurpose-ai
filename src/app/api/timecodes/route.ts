import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { YoutubeTranscript } from "youtube-transcript";

type Priority = "High" | "Medium" | "Low";

type Moment = {
  timestamp: string; // HH:MM:SS
  seconds: number;   // raw seconds for sorting / linking
  title: string;
  priority: Priority;
};

function extractVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.slice(1);
    }
    if (parsed.hostname.includes("youtube.com")) {
      // Handle /watch?v=, /shorts/<id>, /embed/<id>
      const v = parsed.searchParams.get("v");
      if (v) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts[0] === "shorts" || parts[0] === "embed") {
        return parts[1] ?? null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * youtube-transcript inconsistently returns offsets in either ms or seconds
 * depending on which internal code path runs. Detect from the average gap
 * between consecutive items: a gap of >100 implies ms, <=100 implies seconds.
 */
function detectIsMilliseconds(items: { offset: number }[]): boolean {
  if (items.length < 2) {
    return (items[0]?.offset ?? 0) > 1000;
  }
  const first = items[0].offset;
  const last = items[items.length - 1].offset;
  const avgGap = (last - first) / (items.length - 1);
  return avgGap > 100;
}

function formatTimestamp(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}`;
}

function parseTimestampToSeconds(ts: string): number {
  // Accepts HH:MM:SS, MM:SS, or H:MM:SS
  const parts = ts.trim().split(":").map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

function normalizePriority(raw: unknown): Priority {
  const s = String(raw ?? "").toLowerCase();
  if (s.startsWith("h")) return "High";
  if (s.startsWith("l")) return "Low";
  return "Medium";
}

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "YouTube URL is required" }, { status: 400 });
    }

    const videoId = extractVideoId(url);
    if (!videoId) {
      return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
    }

    // Fetch transcript with timestamps
    let transcriptItems;
    try {
      transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
    } catch {
      return NextResponse.json(
        { error: "Could not fetch transcript. Make sure the video has captions enabled." },
        { status: 422 }
      );
    }

    if (!transcriptItems || transcriptItems.length === 0) {
      return NextResponse.json(
        { error: "Transcript is empty. The video may not have captions." },
        { status: 422 }
      );
    }

    const isMs = detectIsMilliseconds(transcriptItems);
    const videoLengthSeconds = (() => {
      const last = transcriptItems[transcriptItems.length - 1];
      const lastOffset = isMs ? last.offset / 1000 : last.offset;
      const lastDuration = isMs ? last.duration / 1000 : last.duration;
      return Math.floor(lastOffset + lastDuration);
    })();

    // Build a timestamped transcript Claude can reason over.
    // Down-sample to keep prompt size sane on very long videos.
    const MAX_LINES = 600;
    const stride = Math.max(1, Math.ceil(transcriptItems.length / MAX_LINES));
    const lines: string[] = [];
    for (let i = 0; i < transcriptItems.length; i += stride) {
      const item = transcriptItems[i];
      const secs = isMs ? item.offset / 1000 : item.offset;
      lines.push(`[${formatTimestamp(secs)}] ${item.text.trim()}`);
    }
    const timestampedTranscript = lines.join("\n").slice(0, 14000);

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "ANTHROPIC_API_KEY is not configured" },
        { status: 500 }
      );
    }

    const client = new Anthropic({ apiKey });

    const prompt = `You are a video editor's assistant. I will give you a YouTube video transcript with timestamps. Your job is to identify the most important, shareable, or chapter-worthy MOMENTS in the video so an editor can quickly find and clip them.

TRANSCRIPT (timestamps are in HH:MM:SS, taken from the actual video):
${timestampedTranscript}

Return ONLY a valid JSON object with this exact shape — no markdown, no commentary:

{
  "moments": [
    { "timestamp": "HH:MM:SS", "title": "Short descriptive label (max ~70 chars)", "priority": "High" | "Medium" | "Low" }
  ]
}

Rules:
- Pick between 8 and 15 moments (fewer for short videos, more for long ones).
- ALWAYS include an "Introduction" moment at or very near 00:00:00.
- Use timestamps that actually appear in the transcript above — don't invent new ones.
- Order the moments by timestamp ascending.
- Titles should be punchy and skimmable: "Introduction", "Key insight on X", "Live demo of Y", "Counter-argument introduced", "Closing call to action", etc. Don't start with "Discusses…" or "Talks about…".
- Priority guide: High = the most quotable or pivotal moments (hooks, big reveals, conclusions). Medium = useful supporting points. Low = nice-to-have context.
- Aim for a mix of priorities — not everything is High.
- Do not exceed the video's actual length.

Return only the JSON.`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const rawContent = message.content[0];
    if (rawContent.type !== "text") {
      throw new Error("Unexpected response type from Claude");
    }

    let parsed: { moments?: Array<{ timestamp?: string; title?: string; priority?: string }> };
    try {
      const cleaned = rawContent.text.replace(/```json\n?|\n?```/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      throw new Error("Failed to parse Claude response as JSON");
    }

    const rawMoments = Array.isArray(parsed.moments) ? parsed.moments : [];

    const moments: Moment[] = rawMoments
      .map((m) => {
        const seconds = parseTimestampToSeconds(String(m.timestamp ?? "0:00"));
        return {
          timestamp: formatTimestamp(seconds),
          seconds,
          title: String(m.title ?? "").trim() || "Untitled moment",
          priority: normalizePriority(m.priority),
        };
      })
      // Drop anything that exceeds the video length (with a small buffer).
      .filter((m) => m.seconds <= videoLengthSeconds + 5)
      .sort((a, b) => a.seconds - b.seconds);

    if (moments.length === 0) {
      return NextResponse.json(
        { error: "Claude did not return any usable moments. Try another video." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      moments,
      videoId,
      videoLengthSeconds,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
    });
  } catch (err) {
    console.error("Timecodes API error:", err);
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
