import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (type === "travel") {
      const items = db.prepare(`
        SELECT * FROM travel_bucket_list
        ORDER BY priority ASC, created_at DESC
      `).all();

      const stats = db.prepare(`
        SELECT
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'wishlist' THEN 1 END) as wishlist,
          COUNT(CASE WHEN status = 'planned' THEN 1 END) as planned,
          COUNT(CASE WHEN status = 'visited' THEN 1 END) as visited
        FROM travel_bucket_list
      `).get();

      return NextResponse.json({ items, stats });
    }

    if (type === "experiences") {
      const items = db.prepare(`
        SELECT * FROM experience_bucket_list
        ORDER BY priority ASC, created_at DESC
      `).all();

      const stats = db.prepare(`
        SELECT
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'wishlist' THEN 1 END) as wishlist,
          COUNT(CASE WHEN status = 'planned' THEN 1 END) as planned,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
        FROM experience_bucket_list
      `).get();

      return NextResponse.json({ items, stats });
    }

    // Default: future plans
    const plans = db.prepare(`
      SELECT * FROM future_plans
      ORDER BY
        CASE timeframe
          WHEN '1_month' THEN 1
          WHEN '3_months' THEN 2
          WHEN '6_months' THEN 3
          WHEN '1_year' THEN 4
          WHEN '5_years' THEN 5
          ELSE 6
        END,
        created_at DESC
    `).all();

    const stats = db.prepare(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'achieved' THEN 1 END) as achieved,
        COUNT(CASE WHEN status = 'paused' THEN 1 END) as paused
      FROM future_plans
    `).get();

    return NextResponse.json({ plans, stats });
  } catch (error) {
    console.error("Error fetching future data:", error);
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { type } = data;

    if (type === "travel") {
      const { destination, country, travelType, priority, estimated_budget, best_time, notes } = data;

      if (!destination) {
        return NextResponse.json({ error: "Destination is required" }, { status: 400 });
      }

      db.prepare(`
        INSERT INTO travel_bucket_list (destination, country, type, priority, estimated_budget, best_time, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        destination,
        country || null,
        travelType || "adventure",
        priority || 3,
        estimated_budget || null,
        best_time || null,
        notes || null
      );

      addXP(10);
      return NextResponse.json({ success: true, xpEarned: 10 });
    }

    if (type === "experience") {
      const { title, category, priority, estimated_cost, notes } = data;

      if (!title) {
        return NextResponse.json({ error: "Title is required" }, { status: 400 });
      }

      db.prepare(`
        INSERT INTO experience_bucket_list (title, category, priority, estimated_cost, notes)
        VALUES (?, ?, ?, ?, ?)
      `).run(title, category || "adventure", priority || 3, estimated_cost || null, notes || null);

      addXP(10);
      return NextResponse.json({ success: true, xpEarned: 10 });
    }

    // Default: future plan
    const { title, category, timeframe, description, milestones } = data;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO future_plans (title, category, timeframe, description, milestones)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      title,
      category || "career",
      timeframe || "1_year",
      description || null,
      milestones || null
    );

    addXP(15);

    const plan = db.prepare("SELECT * FROM future_plans WHERE id = ?").get(result.lastInsertRowid);
    return NextResponse.json({ plan, xpEarned: 15 });
  } catch (error) {
    console.error("Error creating entry:", error);
    return NextResponse.json({ error: "Failed to create entry" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const data = await request.json();
    const { id, type, ...updates } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const fields = Object.keys(updates);
    if (fields.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 });
    }

    const setClause = fields.map((f) => `${f} = ?`).join(", ");
    const values = Object.values(updates);

    let table = "future_plans";
    if (type === "travel") table = "travel_bucket_list";
    if (type === "experience") table = "experience_bucket_list";

    db.prepare(`UPDATE ${table} SET ${setClause} WHERE id = ?`).run(...values, id);

    // Award XP if achieved/completed/visited
    let xpEarned = 0;
    if (updates.status === "achieved" || updates.status === "completed" || updates.status === "visited") {
      xpEarned = 50;
      addXP(xpEarned);
    }

    return NextResponse.json({ success: true, xpEarned });
  } catch (error) {
    console.error("Error updating entry:", error);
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

    let table = "future_plans";
    if (type === "travel") table = "travel_bucket_list";
    if (type === "experience") table = "experience_bucket_list";

    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting entry:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
