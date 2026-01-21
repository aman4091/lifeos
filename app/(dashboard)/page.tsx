"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Scale,
  Target,
  CheckSquare,
  Flame,
  TrendingDown,
  TrendingUp,
  Trophy,
  Sparkles,
  BookOpen,
  Wallet,
  Brain,
  Quote,
  RefreshCw,
  Dumbbell,
  Smile,
  Meh,
  Frown,
} from "lucide-react";
import Link from "next/link";

interface DashboardData {
  user: {
    name: string;
    level: number;
    xp: number;
    streak: number;
    bestStreak: number;
  };
  weight: {
    current: number | null;
    target: number | null;
    change: number | null;
    trend: "up" | "down" | "stable";
  };
  goals: {
    active: number;
    completed: number;
    dailyProgress: number;
  };
  todos: {
    today: number;
    completed: number;
    overdue: number;
  };
  habits: {
    todayCompleted: number;
    todayTotal: number;
    streak: number;
  };
  finance: {
    monthIncome: number;
    monthExpense: number;
    balance: number;
  };
  reading: {
    currentBook: string | null;
    progress: string | null;
  };
  quote: {
    quote: string;
    author: string;
  };
  mood: {
    mood: number;
    energy: number;
  } | null;
  workouts: {
    weekCount: number;
    weekMinutes: number;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await fetch("/api/dashboard");
      const dashboardData = await res.json();
      setData(dashboardData);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const xpProgress = (data.user.xp % 100);
  const xpToNext = 100 - xpProgress;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">
            Good {getGreeting()}, <span className="gradient-text">{data.user.name}</span>!
          </h1>
          <p className="text-muted-foreground">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2">
            <Flame className={`h-5 w-5 ${data.user.streak > 0 ? "text-orange-500 fire-animation" : "text-muted-foreground"}`} />
            <span className="font-medium">{data.user.streak} day streak</span>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            <span className="font-medium">Level {data.user.level}</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
        <QuickAction icon={Scale} label="Log Weight" href="/weight" color="blue" />
        <QuickAction icon={CheckSquare} label="Add Task" href="/todos" color="green" />
        <QuickAction icon={Wallet} label="Add Expense" href="/finance" color="yellow" />
        <QuickAction icon={Brain} label="Log Mood" href="/mental-health" color="purple" />
        <QuickAction icon={BookOpen} label="Log Reading" href="/reading" color="orange" />
        <QuickAction icon={Target} label="New Goal" href="/goals" color="pink" />
      </div>

      {/* Main Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Weight Card */}
        <Card className="card-glow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Weight</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {data.weight.current ? (
              <>
                <div className="text-2xl font-bold">{data.weight.current} kg</div>
                <div className="flex items-center gap-1 text-sm">
                  {data.weight.change !== null && (
                    <>
                      {data.weight.change < 0 ? (
                        <TrendingDown className="h-4 w-4 text-green-500" />
                      ) : data.weight.change > 0 ? (
                        <TrendingUp className="h-4 w-4 text-red-500" />
                      ) : null}
                      <span className={data.weight.change < 0 ? "text-green-500" : data.weight.change > 0 ? "text-red-500" : ""}>
                        {data.weight.change !== 0 && `${Math.abs(data.weight.change).toFixed(1)} kg this week`}
                      </span>
                    </>
                  )}
                </div>
                {data.weight.target && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Target: {data.weight.target} kg
                  </p>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm">No weight logged yet</p>
                <Button size="sm" variant="outline" asChild>
                  <Link href="/weight">Log your first weight</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Goals Card */}
        <Card className="card-glow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Goals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {data.goals.active > 0 ? (
              <>
                <div className="text-2xl font-bold">{data.goals.dailyProgress}%</div>
                <Progress value={data.goals.dailyProgress} className="mt-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  {data.goals.active} active • {data.goals.completed} completed
                </p>
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm">No goals set yet</p>
                <Button size="sm" variant="outline" asChild>
                  <Link href="/goals">Set your first goal</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tasks Card */}
        <Card className="card-glow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Today&apos;s Tasks</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {data.todos.today > 0 ? (
              <>
                <div className="text-2xl font-bold">
                  {data.todos.completed}/{data.todos.today}
                </div>
                <Progress
                  value={(data.todos.completed / data.todos.today) * 100}
                  className="mt-2"
                />
                {data.todos.overdue > 0 && (
                  <Badge variant="destructive" className="mt-2">
                    {data.todos.overdue} overdue
                  </Badge>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm">No tasks for today</p>
                <Button size="sm" variant="outline" asChild>
                  <Link href="/todos">Add a task</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Habits Card */}
        <Card className="card-glow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Habits</CardTitle>
            <Flame className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {data.habits.todayTotal > 0 ? (
              <>
                <div className="text-2xl font-bold">
                  {data.habits.todayCompleted}/{data.habits.todayTotal}
                </div>
                <Progress
                  value={(data.habits.todayCompleted / data.habits.todayTotal) * 100}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  {data.habits.streak} day streak
                </p>
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm">No habits created yet</p>
                <Button size="sm" variant="outline" asChild>
                  <Link href="/habits">Create a habit</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Secondary Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Finance Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Income</span>
                <span className="font-medium text-green-500">₹{data.finance.monthIncome.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Expenses</span>
                <span className="font-medium text-red-500">₹{data.finance.monthExpense.toLocaleString()}</span>
              </div>
              <div className="border-t pt-2 flex justify-between">
                <span className="font-medium">Balance</span>
                <span className={`font-bold ${data.finance.balance >= 0 ? "text-green-500" : "text-red-500"}`}>
                  ₹{data.finance.balance.toLocaleString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reading & Workouts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Reading & Fitness
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.reading.currentBook ? (
                <div>
                  <p className="font-medium">{data.reading.currentBook}</p>
                  <p className="text-sm text-muted-foreground">{data.reading.progress}</p>
                </div>
              ) : (
                <div>
                  <p className="text-muted-foreground text-sm">No book currently reading</p>
                </div>
              )}
              <div className="border-t pt-3 flex items-center gap-3">
                <Dumbbell className="h-5 w-5 text-red-500" />
                <div>
                  <p className="font-medium">{data.workouts.weekCount} workouts this week</p>
                  <p className="text-sm text-muted-foreground">{data.workouts.weekMinutes} minutes</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Daily Quote */}
        <Card className="bg-gradient-to-br from-violet-500/10 to-purple-500/10 border-violet-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Quote className="h-5 w-5 text-violet-500" />
              Daily Motivation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <blockquote className="italic text-muted-foreground">
              &ldquo;{data.quote.quote}&rdquo;
            </blockquote>
            <p className="text-sm mt-2 text-right">— {data.quote.author}</p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Mood (if logged) */}
      {data.mood && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-500" />
              Today&apos;s Check-in
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                {data.mood.mood >= 4 ? (
                  <Smile className="h-8 w-8 text-green-500" />
                ) : data.mood.mood >= 2 ? (
                  <Meh className="h-8 w-8 text-yellow-500" />
                ) : (
                  <Frown className="h-8 w-8 text-red-500" />
                )}
                <div>
                  <p className="font-medium">Mood: {data.mood.mood}/5</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-8 w-8 text-yellow-500" />
                <div>
                  <p className="font-medium">Energy: {data.mood.energy}/5</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* XP Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-500" />
            Your Progress
          </CardTitle>
          <CardDescription>Keep going to level up!</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white font-bold">
                  {data.user.level}
                </div>
                <div>
                  <p className="font-medium">Level {data.user.level}</p>
                  <p className="text-sm text-muted-foreground">{data.user.xp} XP total</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium">{xpToNext} XP to Level {data.user.level + 1}</p>
                <p className="text-sm text-muted-foreground">Best streak: {data.user.bestStreak} days</p>
              </div>
            </div>
            <Progress value={xpProgress} className="h-3" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

function QuickAction({
  icon: Icon,
  label,
  href,
  color,
}: {
  icon: React.ElementType;
  label: string;
  href: string;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    blue: "hover:bg-blue-500/10 hover:text-blue-500 hover:border-blue-500/50",
    green: "hover:bg-green-500/10 hover:text-green-500 hover:border-green-500/50",
    yellow: "hover:bg-yellow-500/10 hover:text-yellow-500 hover:border-yellow-500/50",
    purple: "hover:bg-purple-500/10 hover:text-purple-500 hover:border-purple-500/50",
    orange: "hover:bg-orange-500/10 hover:text-orange-500 hover:border-orange-500/50",
    pink: "hover:bg-pink-500/10 hover:text-pink-500 hover:border-pink-500/50",
  };

  return (
    <Link
      href={href}
      className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-border/50 bg-card p-4 transition-all ${colorClasses[color]}`}
    >
      <Icon className="h-5 w-5" />
      <span className="text-xs font-medium">{label}</span>
    </Link>
  );
}
