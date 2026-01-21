import { NextResponse } from "next/server";
import db, { getUserStats, getProfile } from "@/lib/db";

export async function GET() {
  try {
    const profile = getProfile() as Record<string, unknown> | undefined;
    const stats = getUserStats() as Record<string, unknown> | undefined;

    // Get today's weight
    const todayWeight = db.prepare(`
      SELECT weight FROM weight_log
      WHERE DATE(logged_at) = DATE('now')
      ORDER BY logged_at DESC LIMIT 1
    `).get() as { weight: number } | undefined;

    // Get weight change this week
    const weekAgoWeight = db.prepare(`
      SELECT weight FROM weight_log
      WHERE DATE(logged_at) = DATE('now', '-7 days')
      ORDER BY logged_at DESC LIMIT 1
    `).get() as { weight: number } | undefined;

    const latestWeight = db.prepare(`
      SELECT weight FROM weight_log
      ORDER BY logged_at DESC LIMIT 1
    `).get() as { weight: number } | undefined;

    const weightChange = weekAgoWeight && latestWeight
      ? latestWeight.weight - weekAgoWeight.weight
      : null;

    // Get active goals count
    const activeGoals = db.prepare(`
      SELECT COUNT(*) as count FROM goals WHERE status = 'active'
    `).get() as { count: number };

    // Get today's completed goals
    const todayGoalProgress = db.prepare(`
      SELECT
        COUNT(CASE WHEN goal_type = 'daily' THEN 1 END) as total_daily,
        COUNT(CASE WHEN goal_type = 'daily' AND current_value >= target_value THEN 1 END) as completed_daily
      FROM goals
      WHERE status = 'active'
    `).get() as { total_daily: number; completed_daily: number };

    // Get today's todos
    const todayTodos = db.prepare(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status != 'completed' AND due_date < datetime('now') THEN 1 END) as overdue
      FROM todos
      WHERE DATE(due_date) = DATE('now') OR status = 'in_progress'
    `).get() as { total: number; completed: number; overdue: number };

    // Get today's habits
    const todayHabits = db.prepare(`
      SELECT
        COUNT(DISTINCT h.id) as total,
        COUNT(DISTINCT CASE WHEN hl.completed = 1 THEN h.id END) as completed
      FROM habits h
      LEFT JOIN habit_log hl ON h.id = hl.habit_id AND hl.logged_date = DATE('now')
      WHERE h.is_active = 1 AND (h.frequency = 'daily' OR h.frequency = 'specific_days')
    `).get() as { total: number; completed: number };

    // Get max habit streak
    const maxHabitStreak = db.prepare(`
      SELECT MAX(current_streak) as max_streak FROM habit_streaks
    `).get() as { max_streak: number } | undefined;

    // Get this month's finance
    const monthFinance = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
      FROM transactions
      WHERE strftime('%Y-%m', transaction_date) = strftime('%Y-%m', 'now')
    `).get() as { income: number; expense: number };

    // Get current book
    const currentBook = db.prepare(`
      SELECT title, author, current_chapter, total_chapters
      FROM books
      WHERE status = 'reading'
      ORDER BY started_at DESC
      LIMIT 1
    `).get() as { title: string; author: string; current_chapter: number; total_chapters: number } | undefined;

    // Get today's reading assignment
    const todayAssignment = db.prepare(`
      SELECT ra.*, b.title
      FROM reading_assignments ra
      JOIN books b ON ra.book_id = b.id
      WHERE ra.assigned_date = DATE('now') AND ra.completed = 0
      LIMIT 1
    `).get();

    // Get random quote
    const quote = db.prepare(`
      SELECT quote, author, category FROM quotes
      ORDER BY RANDOM()
      LIMIT 1
    `).get() as { quote: string; author: string; category: string } | undefined;

    return NextResponse.json({
      user: {
        name: profile?.name || "User",
        level: stats?.level || 1,
        xp: stats?.xp || 0,
        xpForNextLevel: 100,
        streak: stats?.current_streak || 0,
        bestStreak: stats?.best_streak || 0,
        perfectDays: stats?.total_perfect_days || 0,
      },
      weight: {
        current: latestWeight?.weight || null,
        today: todayWeight?.weight || null,
        target: profile?.target_weight || null,
        change: weightChange,
        trend: weightChange === null ? "stable" : weightChange < 0 ? "down" : weightChange > 0 ? "up" : "stable",
      },
      goals: {
        active: activeGoals.count,
        dailyTotal: todayGoalProgress.total_daily,
        dailyCompleted: todayGoalProgress.completed_daily,
        dailyProgress: todayGoalProgress.total_daily > 0
          ? Math.round((todayGoalProgress.completed_daily / todayGoalProgress.total_daily) * 100)
          : 0,
      },
      todos: {
        today: todayTodos.total,
        completed: todayTodos.completed,
        overdue: todayTodos.overdue,
      },
      habits: {
        todayTotal: todayHabits.total,
        todayCompleted: todayHabits.completed,
        streak: maxHabitStreak?.max_streak || 0,
      },
      finance: {
        monthIncome: monthFinance.income,
        monthExpense: monthFinance.expense,
        balance: monthFinance.income - monthFinance.expense,
      },
      reading: {
        currentBook: currentBook?.title || null,
        author: currentBook?.author || null,
        progress: currentBook && currentBook.total_chapters
          ? Math.round((currentBook.current_chapter / currentBook.total_chapters) * 100)
          : 0,
        todayAssignment: todayAssignment || null,
      },
      quote: quote || {
        quote: "The journey of a thousand miles begins with a single step.",
        author: "Lao Tzu",
      },
      onboardingCompleted: profile?.onboarding_completed === 1,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
