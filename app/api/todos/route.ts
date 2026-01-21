import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const category = searchParams.get("category");
    const view = searchParams.get("view"); // today, upcoming, overdue, all

    let query = "SELECT * FROM todos WHERE 1=1";
    const params: unknown[] = [];

    if (view === "today") {
      query += " AND (DATE(due_date) = DATE('now') OR status = 'in_progress')";
    } else if (view === "upcoming") {
      query += " AND DATE(due_date) > DATE('now') AND status != 'completed'";
    } else if (view === "overdue") {
      query += " AND DATE(due_date) < DATE('now') AND status != 'completed'";
    }

    if (status) {
      query += " AND status = ?";
      params.push(status);
    }
    if (priority) {
      query += " AND priority = ?";
      params.push(priority);
    }
    if (category) {
      query += " AND category = ?";
      params.push(category);
    }

    query += " ORDER BY CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, due_date ASC";

    const todos = db.prepare(query).all(...params);

    // Get stats
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress,
        COUNT(CASE WHEN DATE(due_date) = DATE('now') AND status != 'completed' THEN 1 END) as today,
        COUNT(CASE WHEN DATE(due_date) < DATE('now') AND status != 'completed' THEN 1 END) as overdue
      FROM todos
    `).get();

    return NextResponse.json({ todos, stats });
  } catch (error) {
    console.error("Error fetching todos:", error);
    return NextResponse.json({ error: "Failed to fetch todos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const {
      title,
      description,
      priority,
      category,
      due_date,
      due_time,
      estimated_minutes,
      parent_id,
      recurring,
      tags,
    } = data;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO todos (title, description, priority, category, due_date, due_time, estimated_minutes, parent_id, recurring, tags)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      description || null,
      priority || "medium",
      category || null,
      due_date || null,
      due_time || null,
      estimated_minutes || null,
      parent_id || null,
      recurring || null,
      tags ? JSON.stringify(tags) : null
    );

    // Award XP
    addXP(5);

    const todo = db.prepare("SELECT * FROM todos WHERE id = ?").get(result.lastInsertRowid);

    return NextResponse.json({ todo, xpEarned: 5 });
  } catch (error) {
    console.error("Error creating todo:", error);
    return NextResponse.json({ error: "Failed to create todo" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const data = await request.json();
    const { id, ...updates } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Handle completion
    if (updates.status === "completed") {
      const existingTodo = db.prepare("SELECT status FROM todos WHERE id = ?").get(id) as { status: string } | undefined;

      if (existingTodo && existingTodo.status !== "completed") {
        updates.completed_at = new Date().toISOString();
        addXP(10); // XP for completing task

        // Log activity
        db.prepare(`
          INSERT INTO activity_log (action_type, entity_type, entity_id, xp_earned)
          VALUES ('complete', 'todo', ?, 10)
        `).run(id);
      }
    }

    const fields = Object.keys(updates);
    if (fields.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 });
    }

    const setClause = fields.map(f => `${f} = ?`).join(", ");
    const values = Object.values(updates);

    db.prepare(`UPDATE todos SET ${setClause} WHERE id = ?`).run(...values, id);

    const todo = db.prepare("SELECT * FROM todos WHERE id = ?").get(id);

    return NextResponse.json({ todo, xpEarned: updates.status === "completed" ? 10 : 0 });
  } catch (error) {
    console.error("Error updating todo:", error);
    return NextResponse.json({ error: "Failed to update todo" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Delete subtasks first
    db.prepare("DELETE FROM todos WHERE parent_id = ?").run(id);
    // Delete todo
    db.prepare("DELETE FROM todos WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting todo:", error);
    return NextResponse.json({ error: "Failed to delete todo" }, { status: 500 });
  }
}
