"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Repeat,
  Plus,
  Flame,
  Trophy,
  CheckCircle2,
  Circle,
  MoreHorizontal,
  Trash2,
  Zap,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Habit {
  id: number;
  name: string;
  description: string | null;
  category: string;
  frequency: string;
  target_count: number;
  time_of_day: string;
  cue: string | null;
  routine: string | null;
  reward: string | null;
  difficulty: number;
  importance: number;
  is_active: number;
  created_at: string;
  current_streak: number;
  best_streak: number;
  completed_today: boolean;
  today_count: number;
}

interface Stats {
  total_habits: number;
  completed_today: number;
  best_current_streak: number;
  all_time_best_streak: number;
}

const categories = [
  { value: "health", label: "Health" },
  { value: "fitness", label: "Fitness" },
  { value: "productivity", label: "Productivity" },
  { value: "learning", label: "Learning" },
  { value: "mindfulness", label: "Mindfulness" },
  { value: "social", label: "Social" },
  { value: "finance", label: "Finance" },
  { value: "other", label: "Other" },
];

const timeOptions = [
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
  { value: "anytime", label: "Anytime" },
];

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "health",
    frequency: "daily",
    target_count: "1",
    time_of_day: "anytime",
    cue: "",
    routine: "",
    reward: "",
  });

  const fetchHabits = async () => {
    try {
      const res = await fetch("/api/habits");
      const data = await res.json();
      setHabits(data.habits);
      setStats(data.stats);
    } catch (error) {
      console.error("Error fetching habits:", error);
      toast.error("Failed to load habits");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHabits();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name) {
      toast.error("Please enter a habit name");
      return;
    }

    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          target_count: parseInt(formData.target_count),
        }),
      });

      if (res.ok) {
        toast.success("Habit created! +10 XP");
        setFormData({
          name: "",
          description: "",
          category: "health",
          frequency: "daily",
          target_count: "1",
          time_of_day: "anytime",
          cue: "",
          routine: "",
          reward: "",
        });
        setDialogOpen(false);
        fetchHabits();
      }
    } catch (error) {
      console.error("Error creating habit:", error);
      toast.error("Failed to create habit");
    }
  };

  const handleToggle = async (habitId: number) => {
    try {
      const res = await fetch("/api/habits", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: habitId, action: "toggle" }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.xpEarned) {
          toast.success(`Habit completed! +${data.xpEarned} XP`);
        }
        fetchHabits();
      }
    } catch (error) {
      console.error("Error toggling habit:", error);
      toast.error("Failed to update habit");
    }
  };

  const handleDelete = async (habitId: number) => {
    try {
      const res = await fetch(`/api/habits?id=${habitId}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Habit archived");
        fetchHabits();
      }
    } catch (error) {
      console.error("Error deleting habit:", error);
      toast.error("Failed to delete habit");
    }
  };

  const completionRate = stats && stats.total_habits > 0
    ? Math.round((stats.completed_today / stats.total_habits) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Habits</h1>
          <p className="text-muted-foreground">Build consistent daily habits</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Habit
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Habit</DialogTitle>
              <DialogDescription>
                Build a new habit using the Cue-Routine-Reward framework
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Habit Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Drink 8 glasses of water"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Why is this habit important to you?"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Time of Day</Label>
                  <Select
                    value={formData.time_of_day}
                    onValueChange={(value) => setFormData({ ...formData, time_of_day: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {timeOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cue">Cue (optional)</Label>
                <Input
                  id="cue"
                  placeholder="What triggers this habit? e.g., After waking up"
                  value={formData.cue}
                  onChange={(e) => setFormData({ ...formData, cue: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reward">Reward (optional)</Label>
                <Input
                  id="reward"
                  placeholder="How will you reward yourself?"
                  value={formData.reward}
                  onChange={(e) => setFormData({ ...formData, reward: e.target.value })}
                />
              </div>

              <Button type="submit" className="w-full">
                <Repeat className="h-4 w-4 mr-2" />
                Create Habit
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Today&apos;s Progress</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.completed_today || 0}/{stats?.total_habits || 0}
            </div>
            <p className="text-xs text-muted-foreground">{completionRate}% complete</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Best Streak</CardTitle>
            <Flame className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">
              {stats?.best_current_streak || 0} days
            </div>
            <p className="text-xs text-muted-foreground">Current best</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">All-Time Best</CardTitle>
            <Trophy className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">
              {stats?.all_time_best_streak || 0} days
            </div>
            <p className="text-xs text-muted-foreground">Personal record</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Habits</CardTitle>
            <Repeat className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total_habits || 0}</div>
            <p className="text-xs text-muted-foreground">Active habits</p>
          </CardContent>
        </Card>
      </div>

      {/* Habits List */}
      {loading ? (
        <div className="flex justify-center p-8">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      ) : habits.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {habits.map((habit) => (
            <Card key={habit.id} className={habit.completed_today ? "border-green-500/50" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {habit.category}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {habit.time_of_day}
                    </Badge>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => handleDelete(habit.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Archive
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <CardTitle className="text-lg">{habit.name}</CardTitle>
                {habit.description && (
                  <CardDescription className="line-clamp-2">
                    {habit.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Streak Display */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Flame className={`h-5 w-5 ${habit.current_streak > 0 ? "text-orange-500 fire-animation" : "text-muted-foreground"}`} />
                      <span className="font-medium">{habit.current_streak} day streak</span>
                    </div>
                    {habit.best_streak > 0 && (
                      <span className="text-xs text-muted-foreground">
                        Best: {habit.best_streak}
                      </span>
                    )}
                  </div>

                  {/* Toggle Button */}
                  <Button
                    variant={habit.completed_today ? "default" : "outline"}
                    className="w-full"
                    onClick={() => handleToggle(habit.id)}
                  >
                    {habit.completed_today ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Completed!
                      </>
                    ) : (
                      <>
                        <Circle className="h-4 w-4 mr-2" />
                        Mark Complete
                      </>
                    )}
                  </Button>

                  {/* Cue & Reward */}
                  {(habit.cue || habit.reward) && (
                    <div className="text-xs text-muted-foreground space-y-1">
                      {habit.cue && <p><strong>Cue:</strong> {habit.cue}</p>}
                      {habit.reward && <p><strong>Reward:</strong> {habit.reward}</p>}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Repeat className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No habits yet</h3>
            <p className="text-muted-foreground text-center mt-1">
              Create your first habit to start building consistency
            </p>
            <Button className="mt-4" onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Habit
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
