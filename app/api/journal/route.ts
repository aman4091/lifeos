import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const limit = parseInt(searchParams.get("limit") || "30");

    if (date) {
      const entry = db.prepare("SELECT * FROM journal_entries WHERE entry_date = ?").get(date);
      return NextResponse.json({ entry });
    }

    const entries = db.prepare(`
      SELECT * FROM journal_entries
      ORDER BY entry_date DESC
      LIMIT ?
    `).all(limit);

    // Get streak
    const streak = calculateJournalStreak();

    // Get stats
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_entries,
        ROUND(AVG(mood), 1) as avg_mood,
        ROUND(AVG(energy), 1) as avg_energy
      FROM journal_entries
    `).get();

    return NextResponse.json({ entries, streak, stats });
  } catch (error) {
    console.error("Error fetching journal entries:", error);
    return NextResponse.json({ error: "Failed to fetch entries" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const {
      content,
      mood,
      energy,
      gratitude,
      wins,
      challenges,
      tomorrow_intentions,
      tags,
      entry_date,
    } = data;

    if (!content) {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }

    const date = entry_date || new Date().toISOString().split("T")[0];

    // Check if entry exists for this date
    const existing = db.prepare("SELECT id FROM journal_entries WHERE entry_date = ?").get(date);

    if (existing) {
      db.prepare(`
        UPDATE journal_entries
        SET content = ?, mood = ?, energy = ?, gratitude = ?, wins = ?,
            challenges = ?, tomorrow_intentions = ?, tags = ?
        WHERE entry_date = ?
      `).run(
        content,
        mood || null,
        energy || null,
        gratitude ? JSON.stringify(gratitude) : null,
        wins ? JSON.stringify(wins) : null,
        challenges || null,
        tomorrow_intentions || null,
        tags ? JSON.stringify(tags) : null,
        date
      );

      return NextResponse.json({ success: true, updated: true });
    }

    db.prepare(`
      INSERT INTO journal_entries (content, mood, energy, gratitude, wins, challenges, tomorrow_intentions, tags, entry_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      content,
      mood || null,
      energy || null,
      gratitude ? JSON.stringify(gratitude) : null,
      wins ? JSON.stringify(wins) : null,
      challenges || null,
      tomorrow_intentions || null,
      tags ? JSON.stringify(tags) : null,
      date
    );

    addXP(20);

    return NextResponse.json({ success: true, xpEarned: 20 });
  } catch (error) {
    console.error("Error saving journal entry:", error);
    return NextResponse.json({ error: "Failed to save entry" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    db.prepare("DELETE FROM journal_entries WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting journal entry:", error);
    return NextResponse.json({ error: "Failed to delete entry" }, { status: 500 });
  }
}

function calculateJournalStreak(): number {
  const entries = db.prepare(`
    SELECT entry_date FROM journal_entries
    ORDER BY entry_date DESC
  `).all() as { entry_date: string }[];

  if (entries.length === 0) return 0;

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);

  for (const entry of entries) {
    const entryDate = new Date(entry.entry_date);
    entryDate.setHours(0, 0, 0, 0);

    const daysDiff = Math.floor((currentDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff === streak || (daysDiff === 0 && streak === 0)) {
      streak++;
      currentDate = entryDate;
    } else if (daysDiff === 1 && streak === 0) {
      // Allow for yesterday if today not logged yet
      streak = 1;
      currentDate = entryDate;
    } else {
      break;
    }
  }

  return streak;
}
