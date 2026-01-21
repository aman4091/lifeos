"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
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
  Dumbbell,
  Plus,
  RefreshCw,
  Flame,
  Clock,
  Zap,
  Calendar,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

interface WorkoutLog {
  id: number;
  workout_type: string;
  exercises: string | null;
  duration_minutes: number;
  calories_burned: number;
  intensity: number;
  notes: string | null;
  logged_at: string;
}

const workoutTypes = [
  { value: "cardio", label: "Cardio", icon: "🏃" },
  { value: "strength", label: "Strength", icon: "💪" },
  { value: "hiit", label: "HIIT", icon: "⚡" },
  { value: "yoga", label: "Yoga", icon: "🧘" },
  { value: "stretching", label: "Stretching", icon: "🤸" },
  { value: "sports", label: "Sports", icon: "⚽" },
  { value: "walking", label: "Walking", icon: "🚶" },
  { value: "cycling", label: "Cycling", icon: "🚴" },
  { value: "swimming", label: "Swimming", icon: "🏊" },
  { value: "other", label: "Other", icon: "🏋️" },
];

export default function WorkoutsPage() {
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [stats, setStats] = useState({ total_workouts: 0, total_minutes: 0, total_calories: 0, today: 0 });
  const [weekStats, setWeekStats] = useState({ count: 0, minutes: 0 });
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const [newWorkout, setNewWorkout] = useState({
    workout_type: "strength",
    duration_minutes: "30",
    calories_burned: "",
    intensity: 3,
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/workouts");
      const data = await res.json();
      setLogs(data.logs || []);
      setStats(data.stats || { total_workouts: 0, total_minutes: 0, total_calories: 0, today: 0 });
      setWeekStats(data.weekStats || { count: 0, minutes: 0 });
    } catch (error) {
      console.error("Error fetching workouts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      const res = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newWorkout,
          duration_minutes: parseInt(newWorkout.duration_minutes) || 0,
          calories_burned: parseInt(newWorkout.calories_burned) || 0,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Workout logged! +${data.xpEarned} XP`);
        setAddDialogOpen(false);
        setNewWorkout({
          workout_type: "strength",
          duration_minutes: "30",
          calories_burned: "",
          intensity: 3,
          notes: "",
        });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to log workout");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/workouts?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Workout deleted");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to delete workout");
    }
  };

  const getWorkoutIcon = (type: string) => {
    return workoutTypes.find((w) => w.value === type)?.icon || "🏋️";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl flex items-center gap-2">
            <Dumbbell className="h-7 w-7 text-red-500" />
            Workouts
          </h1>
          <p className="text-muted-foreground">Track your exercise sessions</p>
        </div>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Log Workout
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log Workout</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Workout Type</Label>
                <Select
                  value={newWorkout.workout_type}
                  onValueChange={(v) => setNewWorkout({ ...newWorkout, workout_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {workoutTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Duration (minutes)</Label>
                  <Input
                    type="number"
                    value={newWorkout.duration_minutes}
                    onChange={(e) => setNewWorkout({ ...newWorkout, duration_minutes: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Calories Burned</Label>
                  <Input
                    type="number"
                    placeholder="Optional"
                    value={newWorkout.calories_burned}
                    onChange={(e) => setNewWorkout({ ...newWorkout, calories_burned: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Intensity ({newWorkout.intensity}/5)</Label>
                <Slider
                  value={[newWorkout.intensity]}
                  min={1}
                  max={5}
                  step={1}
                  onValueChange={([v]) => setNewWorkout({ ...newWorkout, intensity: v })}
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  placeholder="What did you do?"
                  value={newWorkout.notes}
                  onChange={(e) => setNewWorkout({ ...newWorkout, notes: e.target.value })}
                />
              </div>
              <Button className="w-full" onClick={handleAdd}>Log Workout</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-to-br from-red-500/10 to-orange-500/10 border-red-500/20">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Dumbbell className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{stats.total_workouts}</p>
                <p className="text-sm text-muted-foreground">Total Workouts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{stats.total_minutes}</p>
                <p className="text-sm text-muted-foreground">Total Minutes</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Flame className="h-8 w-8 text-orange-500" />
              <div>
                <p className="text-2xl font-bold">{stats.total_calories}</p>
                <p className="text-sm text-muted-foreground">Calories Burned</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Calendar className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{weekStats.count}</p>
                <p className="text-sm text-muted-foreground">This Week</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workout History */}
      <Card>
        <CardHeader>
          <CardTitle>Workout History</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <div className="text-center py-8">
              <Dumbbell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No workouts logged yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getWorkoutIcon(log.workout_type)}</span>
                    <div>
                      <p className="font-medium capitalize">{log.workout_type}</p>
                      <p className="text-sm text-muted-foreground">
                        {log.duration_minutes} min
                        {log.calories_burned > 0 && ` • ${log.calories_burned} cal`}
                        {" • "}Intensity: {log.intensity}/5
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-sm text-muted-foreground">
                      {new Date(log.logged_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-red-500"
                      onClick={() => handleDelete(log.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
