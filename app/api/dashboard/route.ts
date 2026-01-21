import { NextResponse } from "next/server";
import db, { getProfile, getUserStats } from "@/lib/db";

export async function GET() {
  try {
    // User profile and stats
    const profile = getProfile() as { name: string | null; current_weight: number | null; target_weight: number | null } | undefined;
    const stats = getUserStats() as { xp: number; level: number; current_streak: number; best_streak: number } | undefined;

    // Weight data
    const latestWeight = db.prepare(`
      SELECT weight, logged_at
      FROM weight_log
      ORDER BY logged_at DESC
      LIMIT 1
    `).get() as { weight: number; logged_at: string } | undefined;

    const weekAgoWeight = db.prepare(`
      SELECT weight
      FROM weight_log
      WHERE logged_at <= DATE('now', '-7 days')
      ORDER BY logged_at DESC
      LIMIT 1
    `).get() as { weight: number } | undefined;

    const weightChange = latestWeight && weekAgoWeight
      ? latestWeight.weight - weekAgoWeight.weight
      : null;

    // Goals data
    const goalsData = db.prepare(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        AVG(CASE WHEN status = 'active' AND target_value > 0 THEN (current_value / target_value * 100) END) as avg_progress
      FROM goals
    `).get() as { total: number; active: number; completed: number; avg_progress: number | null };

    // Todos data
    const todosData = db.prepare(`
      SELECT
        COUNT(CASE WHEN DATE(due_date) = DATE('now') THEN 1 END) as today,
        COUNT(CASE WHEN DATE(due_date) = DATE('now') AND status = 'done' THEN 1 END) as completed,
        COUNT(CASE WHEN DATE(due_date) < DATE('now') AND status != 'done' THEN 1 END) as overdue
      FROM todos
    `).get() as { today: number; completed: number; overdue: number };

    // Habits data
    const today = new Date().toISOString().split("T")[0];
    const habitsTotal = db.prepare(`
      SELECT COUNT(*) as count FROM habits WHERE is_active = 1
    `).get() as { count: number };

    const habitsCompleted = db.prepare(`
      SELECT COUNT(*) as count
      FROM habit_log hl
      JOIN habits h ON hl.habit_id = h.id
      WHERE hl.logged_date = ? AND hl.completed = 1 AND h.is_active = 1
    `).get(today) as { count: number };

    // Finance data - this month
    const financeData = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
      FROM transactions
      WHERE strftime('%Y-%m', transaction_date) = strftime('%Y-%m', 'now')
    `).get() as { income: number; expense: number };

    // Reading data
    const currentBook = db.prepare(`
      SELECT title, current_page, total_pages
      FROM books
      WHERE status = 'reading'
      ORDER BY updated_at DESC
      LIMIT 1
    `).get() as { title: string; current_page: number; total_pages: number } | undefined;

    // Daily quote
    const quote = db.prepare(`
      SELECT quote, author
      FROM quotes
      ORDER BY RANDOM()
      LIMIT 1
    `).get() as { quote: string; author: string } | undefined;

    // Mental health - today's mood
    const todayMood = db.prepare(`
      SELECT mood, energy
      FROM mood_log
      WHERE DATE(logged_at) = DATE('now')
      ORDER BY logged_at DESC
      LIMIT 1
    `).get() as { mood: number; energy: number } | undefined;

    // Workouts this week
    const weekWorkouts = db.prepare(`
      SELECT COUNT(*) as count, COALESCE(SUM(duration_minutes), 0) as minutes
      FROM workout_log
      WHERE logged_at >= DATE('now', '-7 days')
    `).get() as { count: number; minutes: number };

    return NextResponse.json({
      user: {
        name: profile?.name || "User",
        level: stats?.level || 1,
        xp: stats?.xp || 0,
        streak: stats?.current_streak || 0,
        bestStreak: stats?.best_streak || 0,
      },
      weight: {
        current: latestWeight?.weight || profile?.current_weight || null,
        target: profile?.target_weight || null,
        change: weightChange,
        trend: weightChange === null ? "stable" : (weightChange < 0 ? "down" : "up"),
      },
      goals: {
        active: goalsData.active,
        completed: goalsData.completed,
        dailyProgress: Math.round(goalsData.avg_progress || 0),
      },
      todos: {
        today: todosData.today,
        completed: todosData.completed,
        overdue: todosData.overdue,
      },
      habits: {
        todayCompleted: habitsCompleted.count,
        todayTotal: habitsTotal.count,
        streak: stats?.current_streak || 0,
      },
      finance: {
        monthIncome: financeData.income,
        monthExpense: financeData.expense,
        balance: financeData.income - financeData.expense,
      },
      reading: {
        currentBook: currentBook?.title || null,
        progress: currentBook ? `${currentBook.current_page}/${currentBook.total_pages} pages` : null,
      },
      quote: quote || {
        quote: "The journey of a thousand miles begins with a single step.",
        author: "Lao Tzu",
      },
      mood: todayMood || null,
      workouts: {
        weekCount: weekWorkouts.count,
        weekMinutes: weekWorkouts.minutes,
      },
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
