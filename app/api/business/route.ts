import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    let query = "SELECT * FROM business_ideas WHERE 1=1";
    const params: unknown[] = [];

    if (status) {
      query += " AND status = ?";
      params.push(status);
    }

    query += " ORDER BY potential_score DESC, created_at DESC";

    const ideas = db.prepare(query).all(...params);

    const stats = db.prepare(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'raw' THEN 1 END) as raw,
        COUNT(CASE WHEN status = 'researching' THEN 1 END) as researching,
        COUNT(CASE WHEN status = 'validated' THEN 1 END) as validated,
        COUNT(CASE WHEN status = 'started' THEN 1 END) as started
      FROM business_ideas
    `).get();

    return NextResponse.json({ ideas, stats });
  } catch (error) {
    console.error("Error fetching business ideas:", error);
    return NextResponse.json({ error: "Failed to fetch ideas" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const {
      title,
      description,
      problem,
      solution,
      target_market,
      revenue_model,
      category,
      potential_score,
    } = data;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO business_ideas (title, description, problem, solution, target_market, revenue_model, category, potential_score)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      description || null,
      problem || null,
      solution || null,
      target_market || null,
      revenue_model || null,
      category || "online",
      potential_score || 5
    );

    addXP(10);

    const idea = db.prepare("SELECT * FROM business_ideas WHERE id = ?").get(result.lastInsertRowid);
    return NextResponse.json({ idea, xpEarned: 10 });
  } catch (error) {
    console.error("Error creating business idea:", error);
    return NextResponse.json({ error: "Failed to create idea" }, { status: 500 });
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

    db.prepare(`UPDATE business_ideas SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(
      ...values,
      id
    );

    const idea = db.prepare("SELECT * FROM business_ideas WHERE id = ?").get(id);
    return NextResponse.json({ idea });
  } catch (error) {
    console.error("Error updating business idea:", error);
    return NextResponse.json({ error: "Failed to update idea" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    db.prepare("DELETE FROM business_ideas WHERE id = ?").run(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting business idea:", error);
    return NextResponse.json({ error: "Failed to delete idea" }, { status: 500 });
  }
}
