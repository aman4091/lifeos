import { NextResponse } from "next/server";
import db, { addXP, updateProfile } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get("days") || "30");

    const weights = db.prepare(`
      SELECT id, weight, body_fat_percent, notes, logged_at
      FROM weight_log
      WHERE logged_at >= datetime('now', '-${days} days')
      ORDER BY logged_at DESC
    `).all();

    // Get stats
    const stats = db.prepare(`
      SELECT
        MIN(weight) as min_weight,
        MAX(weight) as max_weight,
        AVG(weight) as avg_weight,
        COUNT(*) as total_entries
      FROM weight_log
    `).get() as { min_weight: number; max_weight: number; avg_weight: number; total_entries: number } | undefined;

    // Get first and latest for total change
    const first = db.prepare("SELECT weight FROM weight_log ORDER BY logged_at ASC LIMIT 1").get() as { weight: number } | undefined;
    const latest = db.prepare("SELECT weight FROM weight_log ORDER BY logged_at DESC LIMIT 1").get() as { weight: number } | undefined;

    const totalChange = first && latest ? latest.weight - first.weight : 0;

    return NextResponse.json({
      weights,
      stats: stats ? {
        ...stats,
        totalChange,
      } : { min_weight: 0, max_weight: 0, avg_weight: 0, total_entries: 0, totalChange: 0 },
    });
  } catch (error) {
    console.error("Error fetching weights:", error);
    return NextResponse.json({ error: "Failed to fetch weights" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { weight, body_fat_percent, notes } = data;

    if (!weight) {
      return NextResponse.json({ error: "Weight is required" }, { status: 400 });
    }

    // Check if already logged today
    const today = db.prepare(`
      SELECT id FROM weight_log
      WHERE DATE(logged_at) = DATE('now')
    `).get();

    if (today) {
      // Update today's entry
      db.prepare(`
        UPDATE weight_log
        SET weight = ?, body_fat_percent = ?, notes = ?
        WHERE id = ?
      `).run(weight, body_fat_percent || null, notes || null, (today as { id: number }).id);
    } else {
      // Insert new entry
      db.prepare(`
        INSERT INTO weight_log (weight, body_fat_percent, notes)
        VALUES (?, ?, ?)
      `).run(weight, body_fat_percent || null, notes || null);

      // Award XP for logging weight
      addXP(10);

      // Check for first weight achievement
      const count = db.prepare("SELECT COUNT(*) as count FROM weight_log").get() as { count: number };
      if (count.count === 1) {
        const stats = db.prepare("SELECT achievements FROM user_stats WHERE id = 1").get() as { achievements: string } | undefined;
        const achievements = stats?.achievements ? JSON.parse(stats.achievements) : [];
        if (!achievements.includes("first_weight")) {
          achievements.push("first_weight");
          db.prepare("UPDATE user_stats SET achievements = ? WHERE id = 1").run(JSON.stringify(achievements));
          addXP(50); // Achievement bonus
        }
      }
    }

    // Update current weight in profile
    updateProfile({ current_weight: weight });

    // Log activity
    db.prepare(`
      INSERT INTO activity_log (action_type, entity_type, details, xp_earned)
      VALUES ('log', 'weight', ?, 10)
    `).run(JSON.stringify({ weight, body_fat_percent, notes }));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error logging weight:", error);
    return NextResponse.json({ error: "Failed to log weight" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    db.prepare("DELETE FROM weight_log WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting weight:", error);
    return NextResponse.json({ error: "Failed to delete weight" }, { status: 500 });
  }
}
