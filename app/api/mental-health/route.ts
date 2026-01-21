import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get("days") || "7");

    // Get mood logs
    const moodLogs = db.prepare(`
      SELECT * FROM mood_log
      WHERE logged_at >= DATE('now', '-${days} days')
      ORDER BY logged_at DESC
    `).all();

    // Get sleep logs
    const sleepLogs = db.prepare(`
      SELECT * FROM sleep_log
      WHERE logged_date >= DATE('now', '-${days} days')
      ORDER BY logged_date DESC
    `).all();

    // Get today's water intake
    const todayWater = db.prepare(`
      SELECT COALESCE(SUM(glasses), 0) as glasses, COALESCE(SUM(ml), 0) as ml
      FROM water_log
      WHERE DATE(logged_at) = DATE('now')
    `).get();

    // Get meditation logs
    const meditationLogs = db.prepare(`
      SELECT * FROM meditation_log
      WHERE logged_at >= DATE('now', '-${days} days')
      ORDER BY logged_at DESC
    `).all();

    // Get today's mood
    const todayMood = db.prepare(`
      SELECT * FROM mood_log
      WHERE DATE(logged_at) = DATE('now')
      ORDER BY logged_at DESC
      LIMIT 1
    `).get();

    // Get averages
    const averages = db.prepare(`
      SELECT
        ROUND(AVG(mood), 1) as avg_mood,
        ROUND(AVG(energy), 1) as avg_energy,
        ROUND(AVG(stress), 1) as avg_stress
      FROM mood_log
      WHERE logged_at >= DATE('now', '-${days} days')
    `).get();

    // Get sleep averages
    const sleepAvg = db.prepare(`
      SELECT ROUND(AVG(duration_hours), 1) as avg_hours, ROUND(AVG(quality), 1) as avg_quality
      FROM sleep_log
      WHERE logged_date >= DATE('now', '-${days} days')
    `).get();

    return NextResponse.json({
      moodLogs,
      sleepLogs,
      meditationLogs,
      todayWater,
      todayMood,
      averages,
      sleepAvg,
    });
  } catch (error) {
    console.error("Error fetching mental health data:", error);
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { action } = data;

    if (action === "log_mood") {
      const { mood, energy, anxiety, stress, notes, triggers } = data;

      if (!mood) {
        return NextResponse.json({ error: "Mood is required" }, { status: 400 });
      }

      db.prepare(`
        INSERT INTO mood_log (mood, energy, anxiety, stress, notes, triggers)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(mood, energy || null, anxiety || null, stress || null, notes || null, triggers || null);

      addXP(10);
      return NextResponse.json({ success: true, xpEarned: 10 });
    }

    if (action === "log_sleep") {
      const { sleep_time, wake_time, duration_hours, quality, notes } = data;

      const today = new Date().toISOString().split("T")[0];

      // Check if already logged today
      const existing = db.prepare("SELECT id FROM sleep_log WHERE logged_date = ?").get(today);
      if (existing) {
        db.prepare(`
          UPDATE sleep_log SET sleep_time = ?, wake_time = ?, duration_hours = ?, quality = ?, notes = ?
          WHERE logged_date = ?
        `).run(sleep_time, wake_time, duration_hours, quality, notes, today);
      } else {
        db.prepare(`
          INSERT INTO sleep_log (sleep_time, wake_time, duration_hours, quality, notes, logged_date)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(sleep_time, wake_time, duration_hours, quality, notes, today);
        addXP(10);
      }

      return NextResponse.json({ success: true, xpEarned: existing ? 0 : 10 });
    }

    if (action === "log_water") {
      const { glasses, ml } = data;

      db.prepare(`
        INSERT INTO water_log (glasses, ml)
        VALUES (?, ?)
      `).run(glasses || 1, ml || 250);

      addXP(2);
      return NextResponse.json({ success: true, xpEarned: 2 });
    }

    if (action === "log_meditation") {
      const { duration_minutes, type, notes } = data;

      if (!duration_minutes) {
        return NextResponse.json({ error: "Duration is required" }, { status: 400 });
      }

      db.prepare(`
        INSERT INTO meditation_log (duration_minutes, type, notes)
        VALUES (?, ?, ?)
      `).run(duration_minutes, type || "silent", notes || null);

      const xp = Math.min(duration_minutes, 30); // Max 30 XP for meditation
      addXP(xp);
      return NextResponse.json({ success: true, xpEarned: xp });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in mental health POST:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
