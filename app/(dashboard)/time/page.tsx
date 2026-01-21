"use client";

import { useState, useEffect, useRef } from "react";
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
  Clock,
  Plus,
  RefreshCw,
  Play,
  Square,
  Timer,
  BarChart3,
  Trash2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

interface TimeBlock {
  id: number;
  title: string;
  category: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number;
  focus_score: number;
  notes: string | null;
  created_at: string;
}

interface Stats {
  sessions: number;
  total_minutes: number;
  avg_focus: number;
}

interface CategoryBreakdown {
  category: string;
  sessions: number;
  total_minutes: number;
}

const categories = [
  { value: "deep_work", label: "Deep Work", color: "bg-purple-500" },
  { value: "meetings", label: "Meetings", color: "bg-blue-500" },
  { value: "learning", label: "Learning", color: "bg-green-500" },
  { value: "admin", label: "Admin", color: "bg-yellow-500" },
  { value: "breaks", label: "Breaks", color: "bg-orange-500" },
  { value: "exercise", label: "Exercise", color: "bg-red-500" },
  { value: "general", label: "General", color: "bg-gray-500" },
];

export default function TimePage() {
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [todayStats, setTodayStats] = useState<Stats>({ sessions: 0, total_minutes: 0, avg_focus: 0 });
  const [weekStats, setWeekStats] = useState<Stats>({ sessions: 0, total_minutes: 0, avg_focus: 0 });
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  // Timer state
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerTask, setTimerTask] = useState("");
  const [timerCategory, setTimerCategory] = useState("deep_work");
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<Date | null>(null);

  const [newBlock, setNewBlock] = useState({
    title: "",
    category: "deep_work",
    duration_minutes: "25",
    focus_score: 4,
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/time");
      const data = await res.json();
      setBlocks(data.recentBlocks || []);
      setTodayStats(data.todayStats || { sessions: 0, total_minutes: 0, avg_focus: 0 });
      setWeekStats(data.weekStats || { sessions: 0, total_minutes: 0, avg_focus: 0 });
      setCategoryBreakdown(data.categoryBreakdown || []);
    } catch (error) {
      console.error("Error fetching time data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const formatMinutes = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  };

  const startTimer = () => {
    if (!timerTask.trim()) {
      toast.error("Please enter a task name");
      return;
    }
    startTimeRef.current = new Date();
    setIsTimerRunning(true);
    toast.success("Timer started!");
  };

  const stopTimer = async () => {
    setIsTimerRunning(false);
    const duration = Math.floor(timerSeconds / 60);

    if (duration < 1) {
      toast.error("Session too short (< 1 min)");
      setTimerSeconds(0);
      return;
    }

    try {
      const res = await fetch("/api/time", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: timerTask,
          category: timerCategory,
          start_time: startTimeRef.current?.toISOString(),
          end_time: new Date().toISOString(),
          duration_minutes: duration,
          focus_score: 4,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Session saved! ${duration} min • +${data.xpEarned} XP`);
        setTimerTask("");
        setTimerSeconds(0);
        startTimeRef.current = null;
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to save session");
    }
  };

  const handleAdd = async () => {
    if (!newBlock.title.trim()) {
      toast.error("Title is required");
      return;
    }

    try {
      const res = await fetch("/api/time", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newBlock,
          duration_minutes: parseInt(newBlock.duration_minutes) || 0,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Time logged! +${data.xpEarned} XP`);
        setAddDialogOpen(false);
        setNewBlock({
          title: "",
          category: "deep_work",
          duration_minutes: "25",
          focus_score: 4,
          notes: "",
        });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to log time");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/time?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Entry deleted");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const getCategoryColor = (cat: string) => {
    return categories.find((c) => c.value === cat)?.color || "bg-gray-500";
  };

  const getCategoryLabel = (cat: string) => {
    return categories.find((c) => c.value === cat)?.label || cat;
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
            <Clock className="h-7 w-7 text-cyan-500" />
            Time Tracking
          </h1>
          <p className="text-muted-foreground">Track your focused work sessions</p>
        </div>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Log Time
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log Time Block</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Task Name</Label>
                <Input
                  placeholder="What did you work on?"
                  value={newBlock.title}
                  onChange={(e) => setNewBlock({ ...newBlock, title: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category</Label>
                  <Select
                    value={newBlock.category}
                    onValueChange={(v) => setNewBlock({ ...newBlock, category: v })}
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
                <div>
                  <Label>Duration (minutes)</Label>
                  <Input
                    type="number"
                    value={newBlock.duration_minutes}
                    onChange={(e) => setNewBlock({ ...newBlock, duration_minutes: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Focus Score ({newBlock.focus_score}/5)</Label>
                <Slider
                  value={[newBlock.focus_score]}
                  min={1}
                  max={5}
                  step={1}
                  onValueChange={([v]) => setNewBlock({ ...newBlock, focus_score: v })}
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  placeholder="Any notes about this session?"
                  value={newBlock.notes}
                  onChange={(e) => setNewBlock({ ...newBlock, notes: e.target.value })}
                />
              </div>
              <Button className="w-full" onClick={handleAdd}>Log Time</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Timer Card */}
      <Card className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border-cyan-500/20">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex-1 w-full md:w-auto">
              <div className="text-center md:text-left mb-4">
                <p className="text-6xl font-mono font-bold">{formatTime(timerSeconds)}</p>
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="What are you working on?"
                  value={timerTask}
                  onChange={(e) => setTimerTask(e.target.value)}
                  disabled={isTimerRunning}
                  className="flex-1"
                />
                <Select
                  value={timerCategory}
                  onValueChange={setTimerCategory}
                  disabled={isTimerRunning}
                >
                  <SelectTrigger className="w-[140px]">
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
            </div>
            <div className="flex gap-2">
              {!isTimerRunning ? (
                <Button size="lg" onClick={startTimer} className="gap-2">
                  <Play className="h-5 w-5" />
                  Start
                </Button>
              ) : (
                <Button size="lg" variant="destructive" onClick={stopTimer} className="gap-2">
                  <Square className="h-5 w-5" />
                  Stop
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Timer className="h-8 w-8 text-cyan-500" />
              <div>
                <p className="text-2xl font-bold">{formatMinutes(todayStats.total_minutes)}</p>
                <p className="text-sm text-muted-foreground">Today</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <BarChart3 className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{todayStats.sessions}</p>
                <p className="text-sm text-muted-foreground">Sessions Today</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{formatMinutes(weekStats.total_minutes)}</p>
                <p className="text-sm text-muted-foreground">This Week</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Zap className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="text-2xl font-bold">{weekStats.avg_focus.toFixed(1)}/5</p>
                <p className="text-sm text-muted-foreground">Avg Focus</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      {categoryBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Weekly Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {categoryBreakdown.map((cat) => {
                const percentage = weekStats.total_minutes > 0
                  ? (cat.total_minutes / weekStats.total_minutes) * 100
                  : 0;
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{getCategoryLabel(cat.category)}</span>
                      <span className="text-muted-foreground">
                        {formatMinutes(cat.total_minutes)} ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full ${getCategoryColor(cat.category)} rounded-full transition-all`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          {blocks.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No time tracked yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {blocks.map((block) => (
                <div
                  key={block.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${getCategoryColor(block.category)}`} />
                    <div>
                      <p className="font-medium">{block.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatMinutes(block.duration_minutes)} • Focus: {block.focus_score}/5
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{getCategoryLabel(block.category)}</Badge>
                    <p className="text-sm text-muted-foreground">
                      {new Date(block.start_time).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-red-500"
                      onClick={() => handleDelete(block.id)}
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
