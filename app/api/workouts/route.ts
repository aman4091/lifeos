import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (type === "exercises") {
      const exercises = db.prepare("SELECT * FROM exercises ORDER BY category, name").all();
      return NextResponse.json({ exercises });
    }

    // Get workout logs
    const logs = db.prepare(`
      SELECT * FROM workout_log
      ORDER BY logged_at DESC
      LIMIT 30
    `).all();

    // Get stats
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_workouts,
        COALESCE(SUM(duration_minutes), 0) as total_minutes,
        COALESCE(SUM(calories_burned), 0) as total_calories,
        COUNT(CASE WHEN DATE(logged_at) = DATE('now') THEN 1 END) as today
      FROM workout_log
    `).get();

    // Get this week's workouts
    const weekStats = db.prepare(`
      SELECT COUNT(*) as count, COALESCE(SUM(duration_minutes), 0) as minutes
      FROM workout_log
      WHERE logged_at >= DATE('now', '-7 days')
    `).get();

    return NextResponse.json({ logs, stats, weekStats });
  } catch (error) {
    console.error("Error fetching workouts:", error);
    return NextResponse.json({ error: "Failed to fetch workouts" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { workout_type, exercises, duration_minutes, calories_burned, intensity, notes } = data;

    db.prepare(`
      INSERT INTO workout_log (workout_type, exercises, duration_minutes, calories_burned, intensity, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      workout_type || "general",
      exercises ? JSON.stringify(exercises) : null,
      duration_minutes || 0,
      calories_burned || 0,
      intensity || 3,
      notes || null
    );

    // Award XP based on duration
    const xp = Math.min(Math.floor((duration_minutes || 0) / 5) * 5, 50);
    addXP(xp);

    return NextResponse.json({ success: true, xpEarned: xp });
  } catch (error) {
    console.error("Error logging workout:", error);
    return NextResponse.json({ error: "Failed to log workout" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    db.prepare("DELETE FROM workout_log WHERE id = ?").run(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting workout:", error);
    return NextResponse.json({ error: "Failed to delete workout" }, { status: 500 });
  }
}
