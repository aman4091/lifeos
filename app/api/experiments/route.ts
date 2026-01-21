import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const status = searchParams.get("status");

    if (id) {
      const experiment = db.prepare("SELECT * FROM experiments WHERE id = ?").get(id);
      const dataPoints = db.prepare(`
        SELECT * FROM experiment_data
        WHERE experiment_id = ?
        ORDER BY logged_at DESC
      `).all(id);
      return NextResponse.json({ experiment, dataPoints });
    }

    let query = "SELECT * FROM experiments WHERE 1=1";
    const params: unknown[] = [];

    if (status) {
      query += " AND status = ?";
      params.push(status);
    }

    query += " ORDER BY created_at DESC";

    const experiments = db.prepare(query).all(...params);

    const stats = db.prepare(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'planned' THEN 1 END) as planned,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'paused' THEN 1 END) as paused
      FROM experiments
    `).get();

    return NextResponse.json({ experiments, stats });
  } catch (error) {
    console.error("Error fetching experiments:", error);
    return NextResponse.json({ error: "Failed to fetch experiments" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { type } = data;

    if (type === "data_point") {
      const { experiment_id, metric_name, value, notes } = data;

      if (!experiment_id || !metric_name) {
        return NextResponse.json({ error: "Experiment ID and metric name are required" }, { status: 400 });
      }

      db.prepare(`
        INSERT INTO experiment_data (experiment_id, metric_name, value, notes)
        VALUES (?, ?, ?, ?)
      `).run(experiment_id, metric_name, value || 0, notes || null);

      addXP(5);
      return NextResponse.json({ success: true, xpEarned: 5 });
    }

    // Create new experiment
    const { title, hypothesis, category, variables, control, duration_days, start_date, end_date } = data;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO experiments (title, hypothesis, category, variables, control, duration_days, start_date, end_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      hypothesis || null,
      category || "lifestyle",
      variables || null,
      control || null,
      duration_days || 14,
      start_date || new Date().toISOString().split("T")[0],
      end_date || null,
      start_date ? "active" : "planned"
    );

    addXP(15);

    const experiment = db.prepare("SELECT * FROM experiments WHERE id = ?").get(result.lastInsertRowid);
    return NextResponse.json({ experiment, xpEarned: 15 });
  } catch (error) {
    console.error("Error creating experiment:", error);
    return NextResponse.json({ error: "Failed to create experiment" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const data = await request.json();
    const { id, ...updates } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const fields = Object.keys(updates);
    if (fields.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 });
    }

    const setClause = fields.map((f) => `${f} = ?`).join(", ");
    const values = Object.values(updates);

    db.prepare(`UPDATE experiments SET ${setClause} WHERE id = ?`).run(...values, id);

    // Award XP if completed
    if (updates.status === "completed") {
      addXP(50);
    }

    const experiment = db.prepare("SELECT * FROM experiments WHERE id = ?").get(id);
    return NextResponse.json({ experiment, xpEarned: updates.status === "completed" ? 50 : 0 });
  } catch (error) {
    console.error("Error updating experiment:", error);
    return NextResponse.json({ error: "Failed to update experiment" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const dataId = searchParams.get("dataId");

    if (dataId) {
      db.prepare("DELETE FROM experiment_data WHERE id = ?").run(dataId);
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    // Delete experiment and its data points
    db.prepare("DELETE FROM experiment_data WHERE experiment_id = ?").run(id);
    db.prepare("DELETE FROM experiments WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting experiment:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
