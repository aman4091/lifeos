import { NextResponse } from "next/server";
import db, { getProfile, updateProfile, getUserStats } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (type === "profile") {
      const profile = getProfile();
      return NextResponse.json({ profile });
    }

    if (type === "stats") {
      const stats = getUserStats();
      return NextResponse.json({ stats });
    }

    if (type === "achievements") {
      const achievements = db.prepare(`
        SELECT a.*,
          CASE WHEN us.achievements LIKE '%' || a.code || '%' THEN 1 ELSE 0 END as unlocked
        FROM achievements a
        LEFT JOIN user_stats us ON us.id = 1
        ORDER BY a.rarity DESC, a.xp_reward DESC
      `).all();
      return NextResponse.json({ achievements });
    }

    // Get all settings
    const settings = db.prepare("SELECT * FROM settings").all();
    const settingsMap: Record<string, string> = {};
    (settings as { key: string; value: string }[]).forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    const profile = getProfile();
    const stats = getUserStats();

    return NextResponse.json({ settings: settingsMap, profile, stats });
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { type } = data;

    if (type === "profile") {
      const { name, age, gender, height_cm, current_weight, target_weight, activity_level, diet_type, wake_time, sleep_time, timezone, primary_goal, motivation } = data;

      updateProfile({
        name,
        age,
        gender,
        height_cm,
        current_weight,
        target_weight,
        activity_level,
        diet_type,
        wake_time,
        sleep_time,
        timezone,
        primary_goal,
        motivation,
      });

      const profile = getProfile();
      return NextResponse.json({ profile, success: true });
    }

    if (type === "setting") {
      const { key, value } = data;

      if (!key) {
        return NextResponse.json({ error: "Key is required" }, { status: 400 });
      }

      db.prepare(`
        INSERT INTO settings (key, value, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP
      `).run(key, value, value);

      return NextResponse.json({ success: true });
    }

    if (type === "reset_stats") {
      db.prepare("UPDATE user_stats SET xp = 0, level = 1, coins = 0, current_streak = 0, achievements = NULL WHERE id = 1").run();
      return NextResponse.json({ success: true });
    }

    if (type === "export") {
      // Export all user data
      const profile = getProfile();
      const stats = getUserStats();
      const habits = db.prepare("SELECT * FROM habits").all();
      const goals = db.prepare("SELECT * FROM goals").all();
      const weightLog = db.prepare("SELECT * FROM weight_log ORDER BY logged_at DESC LIMIT 100").all();
      const workouts = db.prepare("SELECT * FROM workout_log ORDER BY logged_at DESC LIMIT 100").all();
      const transactions = db.prepare("SELECT * FROM transactions ORDER BY transaction_date DESC LIMIT 100").all();
      const journal = db.prepare("SELECT * FROM journal_entries ORDER BY entry_date DESC LIMIT 100").all();

      return NextResponse.json({
        exportDate: new Date().toISOString(),
        profile,
        stats,
        habits,
        goals,
        weightLog,
        workouts,
        transactions,
        journal,
      });
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (type === "all_data") {
      // Clear all user data (keep schema)
      db.exec(`
        DELETE FROM weight_log;
        DELETE FROM measurements;
        DELETE FROM progress_photos;
        DELETE FROM goal_progress;
        DELETE FROM goals;
        DELETE FROM todos;
        DELETE FROM habit_log;
        DELETE FROM habit_streaks;
        DELETE FROM habits;
        DELETE FROM transactions;
        DELETE FROM accounts;
        DELETE FROM investments;
        DELETE FROM debts;
        DELETE FROM savings_goals;
        DELETE FROM reading_log;
        DELETE FROM reading_assignments;
        DELETE FROM books;
        DELETE FROM business_ideas;
        DELETE FROM journal_entries;
        DELETE FROM mood_log;
        DELETE FROM meditation_log;
        DELETE FROM sleep_log;
        DELETE FROM water_log;
        DELETE FROM workout_log;
        DELETE FROM time_blocks;
        DELETE FROM experiment_data;
        DELETE FROM experiments;
        DELETE FROM travel_bucket_list;
        DELETE FROM experience_bucket_list;
        DELETE FROM future_plans;
        DELETE FROM chat_history;
        DELETE FROM activity_log;
        UPDATE user_stats SET xp = 0, level = 1, coins = 0, current_streak = 0, best_streak = 0, total_perfect_days = 0, achievements = NULL;
      `);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (error) {
    console.error("Error deleting data:", error);
    return NextResponse.json({ error: "Failed to delete data" }, { status: 500 });
  }
}
