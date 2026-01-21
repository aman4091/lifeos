"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Brain,
  Moon,
  Droplets,
  Wind,
  Plus,
  RefreshCw,
  Smile,
  Meh,
  Frown,
  Zap,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

interface MoodLog {
  id: number;
  mood: number;
  energy: number | null;
  anxiety: number | null;
  stress: number | null;
  notes: string | null;
  logged_at: string;
}

interface SleepLog {
  id: number;
  sleep_time: string | null;
  wake_time: string | null;
  duration_hours: number;
  quality: number;
  logged_date: string;
}

const moodEmojis = ["😢", "😕", "😐", "🙂", "😊", "😄", "🤩", "😍", "🥳", "🌟"];
const moodColors = [
  "bg-red-500", "bg-red-400", "bg-orange-500", "bg-orange-400", "bg-yellow-500",
  "bg-yellow-400", "bg-green-400", "bg-green-500", "bg-emerald-500", "bg-emerald-400"
];

export default function MentalHealthPage() {
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [todayWater, setTodayWater] = useState({ glasses: 0, ml: 0 });
  const [todayMood, setTodayMood] = useState<MoodLog | null>(null);
  const [averages, setAverages] = useState({ avg_mood: 0, avg_energy: 0, avg_stress: 0 });
  const [sleepAvg, setSleepAvg] = useState({ avg_hours: 0, avg_quality: 0 });
  const [loading, setLoading] = useState(true);

  // Dialog states
  const [moodDialogOpen, setMoodDialogOpen] = useState(false);
  const [sleepDialogOpen, setSleepDialogOpen] = useState(false);
  const [meditationDialogOpen, setMeditationDialogOpen] = useState(false);

  // Form states
  const [moodForm, setMoodForm] = useState({
    mood: 5,
    energy: 5,
    stress: 5,
    notes: "",
  });
  const [sleepForm, setSleepForm] = useState({
    sleep_time: "23:00",
    wake_time: "07:00",
    quality: 3,
    notes: "",
  });
  const [meditationForm, setMeditationForm] = useState({
    duration_minutes: "10",
    type: "silent",
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/mental-health?days=7");
      const data = await res.json();
      setMoodLogs(data.moodLogs || []);
      setSleepLogs(data.sleepLogs || []);
      setTodayWater(data.todayWater || { glasses: 0, ml: 0 });
      setTodayMood(data.todayMood || null);
      setAverages(data.averages || { avg_mood: 0, avg_energy: 0, avg_stress: 0 });
      setSleepAvg(data.sleepAvg || { avg_hours: 0, avg_quality: 0 });
    } catch (error) {
      console.error("Error fetching mental health data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogMood = async () => {
    try {
      const res = await fetch("/api/mental-health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "log_mood", ...moodForm }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Mood logged! +${data.xpEarned} XP`);
        setMoodDialogOpen(false);
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to log mood");
    }
  };

  const handleLogSleep = async () => {
    // Calculate duration
    const sleepDate = new Date(`2000-01-01 ${sleepForm.sleep_time}`);
    let wakeDate = new Date(`2000-01-01 ${sleepForm.wake_time}`);
    if (wakeDate < sleepDate) {
      wakeDate = new Date(`2000-01-02 ${sleepForm.wake_time}`);
    }
    const duration = (wakeDate.getTime() - sleepDate.getTime()) / (1000 * 60 * 60);

    try {
      const res = await fetch("/api/mental-health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_sleep",
          ...sleepForm,
          duration_hours: Math.round(duration * 10) / 10,
        }),
      });

      if (res.ok) {
        toast.success("Sleep logged!");
        setSleepDialogOpen(false);
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to log sleep");
    }
  };

  const handleLogWater = async () => {
    try {
      const res = await fetch("/api/mental-health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "log_water", glasses: 1, ml: 250 }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Water logged! +${data.xpEarned} XP`);
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to log water");
    }
  };

  const handleLogMeditation = async () => {
    try {
      const res = await fetch("/api/mental-health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_meditation",
          ...meditationForm,
          duration_minutes: parseInt(meditationForm.duration_minutes),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Meditation logged! +${data.xpEarned} XP`);
        setMeditationDialogOpen(false);
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to log meditation");
    }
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
      <div>
        <h1 className="text-2xl font-bold md:text-3xl flex items-center gap-2">
          <Brain className="h-7 w-7 text-purple-500" />
          Mental Health
        </h1>
        <p className="text-muted-foreground">Track your wellbeing</p>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Mood Card */}
        <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/20">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                {todayMood ? (
                  <span className="text-3xl">{moodEmojis[todayMood.mood - 1]}</span>
                ) : (
                  <Meh className="h-8 w-8 text-muted-foreground" />
                )}
                <div>
                  <p className="font-medium">Today&apos;s Mood</p>
                  <p className="text-sm text-muted-foreground">
                    {todayMood ? `${todayMood.mood}/10` : "Not logged"}
                  </p>
                </div>
              </div>
            </div>
            <Dialog open={moodDialogOpen} onOpenChange={setMoodDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full" variant={todayMood ? "outline" : "default"}>
                  <Plus className="h-4 w-4 mr-2" />
                  {todayMood ? "Update Mood" : "Log Mood"}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>How are you feeling?</DialogTitle>
                </DialogHeader>
                <div className="space-y-6">
                  <div>
                    <Label>Mood ({moodForm.mood}/10)</Label>
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-2xl">{moodEmojis[moodForm.mood - 1]}</span>
                      <Slider
                        value={[moodForm.mood]}
                        min={1}
                        max={10}
                        step={1}
                        onValueChange={([v]) => setMoodForm({ ...moodForm, mood: v })}
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Energy ({moodForm.energy}/10)</Label>
                    <Slider
                      value={[moodForm.energy]}
                      min={1}
                      max={10}
                      step={1}
                      onValueChange={([v]) => setMoodForm({ ...moodForm, energy: v })}
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label>Stress ({moodForm.stress}/10)</Label>
                    <Slider
                      value={[moodForm.stress]}
                      min={1}
                      max={10}
                      step={1}
                      onValueChange={([v]) => setMoodForm({ ...moodForm, stress: v })}
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label>Notes</Label>
                    <Textarea
                      placeholder="How are you feeling today?"
                      value={moodForm.notes}
                      onChange={(e) => setMoodForm({ ...moodForm, notes: e.target.value })}
                    />
                  </div>
                  <Button className="w-full" onClick={handleLogMood}>Log Mood</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>

        {/* Sleep Card */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-4">
              <Moon className="h-8 w-8 text-blue-500" />
              <div>
                <p className="font-medium">Sleep</p>
                <p className="text-sm text-muted-foreground">Avg: {sleepAvg.avg_hours || 0}h</p>
              </div>
            </div>
            <Dialog open={sleepDialogOpen} onOpenChange={setSleepDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Log Sleep
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Log Last Night&apos;s Sleep</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Slept At</Label>
                      <Input
                        type="time"
                        value={sleepForm.sleep_time}
                        onChange={(e) => setSleepForm({ ...sleepForm, sleep_time: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Woke Up At</Label>
                      <Input
                        type="time"
                        value={sleepForm.wake_time}
                        onChange={(e) => setSleepForm({ ...sleepForm, wake_time: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Sleep Quality ({sleepForm.quality}/5)</Label>
                    <Slider
                      value={[sleepForm.quality]}
                      min={1}
                      max={5}
                      step={1}
                      onValueChange={([v]) => setSleepForm({ ...sleepForm, quality: v })}
                      className="mt-2"
                    />
                  </div>
                  <Button className="w-full" onClick={handleLogSleep}>Log Sleep</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>

        {/* Water Card */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Droplets className="h-8 w-8 text-cyan-500" />
                <div>
                  <p className="font-medium">Water</p>
                  <p className="text-sm text-muted-foreground">{todayWater.glasses} glasses today</p>
                </div>
              </div>
            </div>
            <Button className="w-full" variant="outline" onClick={handleLogWater}>
              <Plus className="h-4 w-4 mr-2" />
              Add Glass
            </Button>
          </CardContent>
        </Card>

        {/* Meditation Card */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-4">
              <Wind className="h-8 w-8 text-teal-500" />
              <div>
                <p className="font-medium">Meditation</p>
                <p className="text-sm text-muted-foreground">Mindfulness</p>
              </div>
            </div>
            <Dialog open={meditationDialogOpen} onOpenChange={setMeditationDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Log Session
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Log Meditation</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Duration (minutes)</Label>
                    <Input
                      type="number"
                      value={meditationForm.duration_minutes}
                      onChange={(e) => setMeditationForm({ ...meditationForm, duration_minutes: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Select
                      value={meditationForm.type}
                      onValueChange={(v) => setMeditationForm({ ...meditationForm, type: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="silent">Silent</SelectItem>
                        <SelectItem value="guided">Guided</SelectItem>
                        <SelectItem value="breathing">Breathing</SelectItem>
                        <SelectItem value="body_scan">Body Scan</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full" onClick={handleLogMeditation}>Log Meditation</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">7-Day Avg Mood</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="text-3xl">{moodEmojis[Math.round(averages.avg_mood || 5) - 1]}</span>
              <span className="text-2xl font-bold">{averages.avg_mood || "-"}/10</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">7-Day Avg Energy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Zap className="h-6 w-6 text-yellow-500" />
              <span className="text-2xl font-bold">{averages.avg_energy || "-"}/10</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">7-Day Avg Sleep</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Moon className="h-6 w-6 text-blue-500" />
              <span className="text-2xl font-bold">{sleepAvg.avg_hours || "-"} hrs</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Logs */}
      <Tabs defaultValue="mood">
        <TabsList>
          <TabsTrigger value="mood">Mood History</TabsTrigger>
          <TabsTrigger value="sleep">Sleep History</TabsTrigger>
        </TabsList>

        <TabsContent value="mood" className="space-y-4">
          {moodLogs.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Smile className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No mood logs yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {moodLogs.map((log) => (
                <Card key={log.id}>
                  <CardContent className="py-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{moodEmojis[log.mood - 1]}</span>
                        <div>
                          <p className="font-medium">Mood: {log.mood}/10</p>
                          <p className="text-sm text-muted-foreground">
                            Energy: {log.energy || "-"} | Stress: {log.stress || "-"}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(log.logged_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    {log.notes && (
                      <p className="text-sm text-muted-foreground mt-2 pl-11">{log.notes}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="sleep" className="space-y-4">
          {sleepLogs.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Moon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No sleep logs yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {sleepLogs.map((log) => (
                <Card key={log.id}>
                  <CardContent className="py-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Moon className="h-6 w-6 text-blue-500" />
                        <div>
                          <p className="font-medium">{log.duration_hours} hours</p>
                          <p className="text-sm text-muted-foreground">
                            Quality: {log.quality}/5 | {log.sleep_time} - {log.wake_time}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(log.logged_date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
