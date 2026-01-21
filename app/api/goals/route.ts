import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type"); // daily, weekly, monthly, quarterly, yearly
    const status = searchParams.get("status"); // active, completed, failed, paused
    const category = searchParams.get("category");

    let query = "SELECT * FROM goals WHERE 1=1";
    const params: unknown[] = [];

    if (type) {
      query += " AND goal_type = ?";
      params.push(type);
    }
    if (status) {
      query += " AND status = ?";
      params.push(status);
    }
    if (category) {
      query += " AND category = ?";
      params.push(category);
    }

    query += " ORDER BY created_at DESC";

    const goals = db.prepare(query).all(...params) as Record<string, unknown>[];

    // Get progress for each goal
    const goalsWithProgress = goals.map((goal) => {
      const progress = db.prepare(`
        SELECT * FROM goal_progress
        WHERE goal_id = ?
        ORDER BY logged_at DESC
        LIMIT 10
      `).all(goal.id);

      return { ...goal, progress };
    });

    // Get summary stats
    const stats = db.prepare(`
      SELECT
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed,
        COUNT(CASE WHEN goal_type = 'daily' AND status = 'active' THEN 1 END) as daily_active,
        COUNT(CASE WHEN goal_type = 'weekly' AND status = 'active' THEN 1 END) as weekly_active,
        COUNT(CASE WHEN goal_type = 'monthly' AND status = 'active' THEN 1 END) as monthly_active
      FROM goals
    `).get();

    return NextResponse.json({ goals: goalsWithProgress, stats });
  } catch (error) {
    console.error("Error fetching goals:", error);
    return NextResponse.json({ error: "Failed to fetch goals" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const {
      title,
      description,
      category,
      goal_type,
      target_value,
      unit,
      start_date,
      end_date,
      parent_goal_id,
    } = data;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO goals (title, description, category, goal_type, target_value, unit, start_date, end_date, parent_goal_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      description || null,
      category || "personal",
      goal_type || "daily",
      target_value || 1,
      unit || null,
      start_date || new Date().toISOString().split("T")[0],
      end_date || null,
      parent_goal_id || null
    );

    // Award XP for creating a goal
    addXP(15);

    // Log activity
    db.prepare(`
      INSERT INTO activity_log (action_type, entity_type, entity_id, xp_earned)
      VALUES ('create', 'goal', ?, 15)
    `).run(result.lastInsertRowid);

    const goal = db.prepare("SELECT * FROM goals WHERE id = ?").get(result.lastInsertRowid);

    return NextResponse.json({ goal, xpEarned: 15 });
  } catch (error) {
    console.error("Error creating goal:", error);
    return NextResponse.json({ error: "Failed to create goal" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const data = await request.json();
    const { id, ...updates } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // If updating progress
    if (updates.progress_value !== undefined) {
      db.prepare(`
        INSERT INTO goal_progress (goal_id, value, notes)
        VALUES (?, ?, ?)
      `).run(id, updates.progress_value, updates.progress_notes || null);

      // Update current_value in goals table
      db.prepare(`
        UPDATE goals SET current_value = current_value + ? WHERE id = ?
      `).run(updates.progress_value, id);

      // Check if goal is completed
      const goal = db.prepare("SELECT * FROM goals WHERE id = ?").get(id) as { target_value: number; current_value: number; status: string } | undefined;
      if (goal && goal.current_value >= goal.target_value && goal.status === "active") {
        db.prepare("UPDATE goals SET status = 'completed' WHERE id = ?").run(id);
        addXP(50); // Bonus XP for completing goal

        // Log activity
        db.prepare(`
          INSERT INTO activity_log (action_type, entity_type, entity_id, xp_earned)
          VALUES ('complete', 'goal', ?, 50)
        `).run(id);
      }

      addXP(5); // XP for logging progress

      return NextResponse.json({ success: true, xpEarned: 5 });
    }

    // Regular updates
    const fields = Object.keys(updates);
    if (fields.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 });
    }

    const setClause = fields.map(f => `${f} = ?`).join(", ");
    const values = Object.values(updates);

    db.prepare(`UPDATE goals SET ${setClause} WHERE id = ?`).run(...values, id);

    const goal = db.prepare("SELECT * FROM goals WHERE id = ?").get(id);

    return NextResponse.json({ goal });
  } catch (error) {
    console.error("Error updating goal:", error);
    return NextResponse.json({ error: "Failed to update goal" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Delete progress first
    db.prepare("DELETE FROM goal_progress WHERE goal_id = ?").run(id);
    // Delete goal
    db.prepare("DELETE FROM goals WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting goal:", error);
    return NextResponse.json({ error: "Failed to delete goal" }, { status: 500 });
  }
}
