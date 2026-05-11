import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { YoutubeTranscript } from "youtube-transcript";

function extractVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.slice(1);
    }
    return parsed.searchParams.get("v");
  } catch {
    return null;
  }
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

    // Fetch transcript
    let transcriptItems;
    try {
      transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
    } catch {
      return NextResponse.json(
        { error: "Could not fetch transcript. Make sure the video has captions enabled." },
        { status: 422 }
      );
    }

    const transcript = transcriptItems
      .map((item) => item.text)
      .join(" ")
      .slice(0, 8000); // cap to avoid token limits

    if (!transcript.trim()) {
      return NextResponse.json(
        { error: "Transcript is empty. The video may not have captions." },
        { status: 422 }
      );
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "ANTHROPIC_API_KEY is not configured" },
        { status: 500 }
      );
    }

    const client = new Anthropic({ apiKey });

    const prompt = `You are a world-class social media content strategist. I will give you the transcript of a YouTube video. Your job is to repurpose it into 4 different content formats.

TRANSCRIPT:
${transcript}

Create all 4 formats below. Return ONLY a valid JSON object with these exact keys: tiktok, linkedin, twitter, newsletter. No markdown, no explanation.

Rules:
- tiktok: A punchy TikTok caption under 150 characters. Hook-first, use 2-3 relevant emojis, end with a CTA or question.
- linkedin: A professional LinkedIn post around 1200 characters. Start with a strong hook line, tell the story with insights and takeaways, end with a question to drive comments. Use line breaks for readability.
- twitter: A Twitter/X thread of exactly 5 tweets. Number them 1/5, 2/5, 3/5, 4/5, 5/5. Each tweet under 280 characters. First tweet is the hook. Last tweet is the CTA/summary.
- newsletter: A friendly newsletter summary around 200 words. Conversational tone, key insights bullet points, and a closing thought.

Return only the JSON object.`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const rawContent = message.content[0];
    if (rawContent.type !== "text") {
      throw new Error("Unexpected response type from Claude");
    }

    let results;
    try {
      // Strip any markdown code fences if present
      const cleaned = rawContent.text.replace(/```json\n?|\n?```/g, "").trim();
      results = JSON.parse(cleaned);
    } catch {
      throw new Error("Failed to parse Claude response as JSON");
    }

    // Try to get video title from transcript beginning
    const videoTitle = transcriptItems.length > 0
      ? `Video ID: ${videoId}`
      : `Video ID: ${videoId}`;

    return NextResponse.json({ results, videoTitle });
  } catch (err) {
    console.error("Repurpose API error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
