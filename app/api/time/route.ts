import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (type === "routines") {
      const routines = db.prepare("SELECT * FROM routines WHERE is_active = 1").all();
      return NextResponse.json({ routines });
    }

    // Get time blocks for today and recent
    const today = new Date().toISOString().split("T")[0];

    const todayBlocks = db.prepare(`
      SELECT * FROM time_blocks
      WHERE DATE(start_time) = DATE(?)
      ORDER BY start_time DESC
    `).all(today);

    const recentBlocks = db.prepare(`
      SELECT * FROM time_blocks
      ORDER BY start_time DESC
      LIMIT 50
    `).all();

    // Get today's stats
    const todayStats = db.prepare(`
      SELECT
        COUNT(*) as sessions,
        COALESCE(SUM(duration_minutes), 0) as total_minutes,
        COALESCE(AVG(focus_score), 0) as avg_focus
      FROM time_blocks
      WHERE DATE(start_time) = DATE(?)
    `).get(today);

    // Get weekly stats
    const weekStats = db.prepare(`
      SELECT
        COUNT(*) as sessions,
        COALESCE(SUM(duration_minutes), 0) as total_minutes,
        COALESCE(AVG(focus_score), 0) as avg_focus
      FROM time_blocks
      WHERE start_time >= DATE('now', '-7 days')
    `).get();

    // Get category breakdown
    const categoryBreakdown = db.prepare(`
      SELECT
        category,
        COUNT(*) as sessions,
        SUM(duration_minutes) as total_minutes
      FROM time_blocks
      WHERE start_time >= DATE('now', '-7 days')
      GROUP BY category
      ORDER BY total_minutes DESC
    `).all();

    return NextResponse.json({
      todayBlocks,
      recentBlocks,
      todayStats,
      weekStats,
      categoryBreakdown,
    });
  } catch (error) {
    console.error("Error fetching time data:", error);
    return NextResponse.json({ error: "Failed to fetch time data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { type } = data;

    if (type === "routine") {
      const { name, routineType, items, target_duration_minutes } = data;

      if (!name) {
        return NextResponse.json({ error: "Name is required" }, { status: 400 });
      }

      const result = db.prepare(`
        INSERT INTO routines (name, type, items, target_duration_minutes)
        VALUES (?, ?, ?, ?)
      `).run(
        name,
        routineType || "morning",
        items ? JSON.stringify(items) : null,
        target_duration_minutes || 30
      );

      const routine = db.prepare("SELECT * FROM routines WHERE id = ?").get(result.lastInsertRowid);
      return NextResponse.json({ routine });
    }

    // Default: create time block
    const { title, category, start_time, end_time, duration_minutes, focus_score, notes } = data;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO time_blocks (title, category, start_time, end_time, duration_minutes, focus_score, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      category || "general",
      start_time || new Date().toISOString(),
      end_time || null,
      duration_minutes || 0,
      focus_score || 3,
      notes || null
    );

    // Award XP based on duration and focus
    const xp = Math.min(Math.floor((duration_minutes || 0) / 10) * 5 + (focus_score || 3) * 2, 50);
    addXP(xp);

    const block = db.prepare("SELECT * FROM time_blocks WHERE id = ?").get(result.lastInsertRowid);
    return NextResponse.json({ block, xpEarned: xp });
  } catch (error) {
    console.error("Error creating time entry:", error);
    return NextResponse.json({ error: "Failed to create time entry" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const data = await request.json();
    const { id, type, ...updates } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    if (type === "routine") {
      const fields = Object.keys(updates);
      if (fields.length === 0) {
        return NextResponse.json({ error: "No updates provided" }, { status: 400 });
      }

      const setClause = fields.map((f) => `${f} = ?`).join(", ");
      const values = Object.values(updates);

      db.prepare(`UPDATE routines SET ${setClause} WHERE id = ?`).run(...values, id);
      const routine = db.prepare("SELECT * FROM routines WHERE id = ?").get(id);
      return NextResponse.json({ routine });
    }

    // Update time block
    const fields = Object.keys(updates);
    if (fields.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 });
    }

    const setClause = fields.map((f) => `${f} = ?`).join(", ");
    const values = Object.values(updates);

    db.prepare(`UPDATE time_blocks SET ${setClause} WHERE id = ?`).run(...values, id);
    const block = db.prepare("SELECT * FROM time_blocks WHERE id = ?").get(id);
    return NextResponse.json({ block });
  } catch (error) {
    console.error("Error updating time entry:", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const type = searchParams.get("type");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    if (type === "routine") {
      db.prepare("DELETE FROM routines WHERE id = ?").run(id);
    } else {
      db.prepare("DELETE FROM time_blocks WHERE id = ?").run(id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
