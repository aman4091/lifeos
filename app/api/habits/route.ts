import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET() {
  try {
    const habits = db.prepare(`
      SELECT h.*,
        COALESCE(hs.current_streak, 0) as current_streak,
        COALESCE(hs.best_streak, 0) as best_streak,
        COALESCE(hs.last_completed, '') as last_completed
      FROM habits h
      LEFT JOIN habit_streaks hs ON h.id = hs.habit_id
      WHERE h.is_active = 1
      ORDER BY h.created_at DESC
    `).all() as Record<string, unknown>[];

    // Get today's completion status for each habit
    const habitsWithStatus = habits.map((habit) => {
      const todayLog = db.prepare(`
        SELECT * FROM habit_log
        WHERE habit_id = ? AND logged_date = DATE('now')
      `).get(habit.id);

      return {
        ...habit,
        completed_today: todayLog ? (todayLog as { completed: number }).completed === 1 : false,
        today_count: todayLog ? (todayLog as { count: number }).count : 0,
      };
    });

    // Get stats
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_habits,
        (SELECT COUNT(DISTINCT habit_id) FROM habit_log WHERE completed = 1 AND logged_date = DATE('now')) as completed_today,
        (SELECT MAX(current_streak) FROM habit_streaks) as best_current_streak,
        (SELECT MAX(best_streak) FROM habit_streaks) as all_time_best_streak
      FROM habits WHERE is_active = 1
    `).get();

    return NextResponse.json({ habits: habitsWithStatus, stats });
  } catch (error) {
    console.error("Error fetching habits:", error);
    return NextResponse.json({ error: "Failed to fetch habits" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const {
      name,
      description,
      category,
      frequency,
      specific_days,
      target_count,
      time_of_day,
      cue,
      routine,
      reward,
      difficulty,
      importance,
    } = data;

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO habits (name, description, category, frequency, specific_days, target_count, time_of_day, cue, routine, reward, difficulty, importance)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name,
      description || null,
      category || "health",
      frequency || "daily",
      specific_days ? JSON.stringify(specific_days) : null,
      target_count || 1,
      time_of_day || "anytime",
      cue || null,
      routine || null,
      reward || null,
      difficulty || 3,
      importance || 3
    );

    // Initialize streak
    db.prepare(`
      INSERT INTO habit_streaks (habit_id, current_streak, best_streak)
      VALUES (?, 0, 0)
    `).run(result.lastInsertRowid);

    // Award XP
    addXP(10);

    const habit = db.prepare("SELECT * FROM habits WHERE id = ?").get(result.lastInsertRowid);

    return NextResponse.json({ habit, xpEarned: 10 });
  } catch (error) {
    console.error("Error creating habit:", error);
    return NextResponse.json({ error: "Failed to create habit" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const data = await request.json();
    const { id, action, ...updates } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Handle habit completion toggle
    if (action === "toggle") {
      const today = new Date().toISOString().split("T")[0];

      const existingLog = db.prepare(`
        SELECT * FROM habit_log WHERE habit_id = ? AND logged_date = ?
      `).get(id, today) as { id: number; completed: number } | undefined;

      if (existingLog) {
        // Toggle completion
        const newCompleted = existingLog.completed === 1 ? 0 : 1;
        db.prepare(`
          UPDATE habit_log SET completed = ?, count = ? WHERE id = ?
        `).run(newCompleted, newCompleted, existingLog.id);

        if (newCompleted === 1) {
          // Update streak
          updateStreak(id);
          addXP(15);
        } else {
          // Recalculate streak
          recalculateStreak(id);
        }
      } else {
        // Create new log
        db.prepare(`
          INSERT INTO habit_log (habit_id, completed, count, logged_date)
          VALUES (?, 1, 1, ?)
        `).run(id, today);

        // Update streak
        updateStreak(id);
        addXP(15);
      }

      // Log activity
      db.prepare(`
        INSERT INTO activity_log (action_type, entity_type, entity_id, xp_earned)
        VALUES ('complete', 'habit', ?, 15)
      `).run(id);

      const habit = db.prepare(`
        SELECT h.*,
          COALESCE(hs.current_streak, 0) as current_streak,
          COALESCE(hs.best_streak, 0) as best_streak
        FROM habits h
        LEFT JOIN habit_streaks hs ON h.id = hs.habit_id
        WHERE h.id = ?
      `).get(id);

      return NextResponse.json({ habit, xpEarned: 15 });
    }

    // Regular updates
    const fields = Object.keys(updates);
    if (fields.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 });
    }

    const setClause = fields.map(f => `${f} = ?`).join(", ");
    const values = Object.values(updates);

    db.prepare(`UPDATE habits SET ${setClause} WHERE id = ?`).run(...values, id);

    const habit = db.prepare("SELECT * FROM habits WHERE id = ?").get(id);

    return NextResponse.json({ habit });
  } catch (error) {
    console.error("Error updating habit:", error);
    return NextResponse.json({ error: "Failed to update habit" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Soft delete by deactivating
    db.prepare("UPDATE habits SET is_active = 0 WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting habit:", error);
    return NextResponse.json({ error: "Failed to delete habit" }, { status: 500 });
  }
}

function updateStreak(habitId: number) {
  const today = new Date().toISOString().split("T")[0];

  const streakData = db.prepare(`
    SELECT * FROM habit_streaks WHERE habit_id = ?
  `).get(habitId) as { current_streak: number; best_streak: number; last_completed: string } | undefined;

  if (!streakData) {
    db.prepare(`
      INSERT INTO habit_streaks (habit_id, current_streak, best_streak, last_completed)
      VALUES (?, 1, 1, ?)
    `).run(habitId, today);
    return;
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0];

  let newStreak = 1;

  // Check if completed yesterday
  if (streakData.last_completed === yesterdayStr) {
    newStreak = streakData.current_streak + 1;
  } else if (streakData.last_completed === today) {
    // Already completed today, don't update
    return;
  }

  const newBest = Math.max(newStreak, streakData.best_streak);

  db.prepare(`
    UPDATE habit_streaks
    SET current_streak = ?, best_streak = ?, last_completed = ?
    WHERE habit_id = ?
  `).run(newStreak, newBest, today, habitId);
}

function recalculateStreak(habitId: number) {
  // Get all completed logs for this habit, ordered by date desc
  const logs = db.prepare(`
    SELECT logged_date FROM habit_log
    WHERE habit_id = ? AND completed = 1
    ORDER BY logged_date DESC
  `).all(habitId) as Array<{ logged_date: string }>;

  if (logs.length === 0) {
    db.prepare(`
      UPDATE habit_streaks
      SET current_streak = 0, last_completed = NULL
      WHERE habit_id = ?
    `).run(habitId);
    return;
  }

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);

  for (const log of logs) {
    const logDate = new Date(log.logged_date);
    logDate.setHours(0, 0, 0, 0);

    const daysDiff = Math.floor((currentDate.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff === streak || (daysDiff === 0 && streak === 0)) {
      streak++;
      currentDate = logDate;
    } else {
      break;
    }
  }

  db.prepare(`
    UPDATE habit_streaks
    SET current_streak = ?, last_completed = ?
    WHERE habit_id = ?
  `).run(streak, logs[0].logged_date, habitId);
}
