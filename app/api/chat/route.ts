import { NextResponse } from "next/server";
import db from "@/lib/db";
import { chatWithAI, generateDailyMotivation, generateMealSuggestions, generateWorkoutPlan, generateWeeklyReport } from "@/lib/gemini";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    if (action === "history") {
      const history = db.prepare(`
        SELECT * FROM chat_history
        ORDER BY created_at DESC
        LIMIT 50
      `).all();
      return NextResponse.json({ history: history.reverse() });
    }

    if (action === "daily_motivation") {
      const motivation = await generateDailyMotivation();
      return NextResponse.json({ motivation });
    }

    if (action === "weekly_report") {
      const report = await generateWeeklyReport();
      return NextResponse.json({ report });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in chat GET:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { action, message, preferences } = data;

    if (action === "chat") {
      if (!message) {
        return NextResponse.json({ error: "Message is required" }, { status: 400 });
      }

      // Get recent chat history for context
      const recentHistory = db.prepare(`
        SELECT role, content FROM chat_history
        ORDER BY created_at DESC
        LIMIT 10
      `).all() as Array<{ role: string; content: string }>;

      const response = await chatWithAI(message, recentHistory.reverse());
      return NextResponse.json({ response });
    }

    if (action === "meal_suggestions") {
      const suggestions = await generateMealSuggestions(preferences || {});
      return NextResponse.json({ suggestions });
    }

    if (action === "workout_plan") {
      const plan = await generateWorkoutPlan(preferences || { duration: 30, equipment: "none", focus: "full body" });
      return NextResponse.json({ plan });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in chat POST:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    db.prepare("DELETE FROM chat_history").run();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error clearing chat:", error);
    return NextResponse.json({ error: "Failed to clear chat" }, { status: 500 });
  }
}
