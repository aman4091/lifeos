import { NextResponse } from "next/server";
import db from "@/lib/db";
import {
  fetchYouTubeVideos,
  markVideoWatched,
  getWatchedCount,
  clearWatchedHistory
} from "@/lib/youtube";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");
    const category = searchParams.get("category") || "motivation";

    // Fetch fresh videos from YouTube
    if (action === "videos") {
      const videos = await fetchYouTubeVideos(category, 15);
      const watchedCount = getWatchedCount();
      return NextResponse.json({ videos, watchedCount });
    }

    // Get watched count
    if (action === "watched_count") {
      const count = getWatchedCount();
      return NextResponse.json({ count });
    }

    // Default: return quotes and initial videos
    const quotes = db.prepare("SELECT * FROM quotes ORDER BY RANDOM()").all();
    const videos = await fetchYouTubeVideos(category, 10);
    const watchedCount = getWatchedCount();

    return NextResponse.json({ quotes, videos, watchedCount });
  } catch (error) {
    console.error("Error fetching motivation data:", error);
    return NextResponse.json({ error: "Failed to fetch motivation data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { action, videoId, title, category, quote, author } = data;

    // Mark video as watched
    if (action === "watched") {
      if (!videoId) {
        return NextResponse.json({ error: "Video ID required" }, { status: 400 });
      }
      markVideoWatched(videoId, title || "", category || "motivation");
      return NextResponse.json({ success: true });
    }

    // Add new quote
    if (action === "add_quote") {
      if (!quote) {
        return NextResponse.json({ error: "Quote is required" }, { status: 400 });
      }
      const result = db.prepare(`
        INSERT INTO quotes (quote, author, category)
        VALUES (?, ?, ?)
      `).run(quote, author || "Unknown", category || "motivation");
      const newQuote = db.prepare("SELECT * FROM quotes WHERE id = ?").get(result.lastInsertRowid);
      return NextResponse.json({ quote: newQuote });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in motivation POST:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const data = await request.json();
    const { id, is_favorite } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    db.prepare("UPDATE quotes SET is_favorite = ? WHERE id = ?").run(is_favorite, id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating quote:", error);
    return NextResponse.json({ error: "Failed to update quote" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    // Clear watched history
    if (action === "clear_watched") {
      clearWatchedHistory();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in motivation DELETE:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
