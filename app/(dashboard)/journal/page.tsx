"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  PenLine,
  Plus,
  RefreshCw,
  Calendar,
  Flame,
  Sparkles,
  Trophy,
  Target,
  ChevronLeft,
  ChevronRight,
  Save,
} from "lucide-react";
import { toast } from "sonner";

interface JournalEntry {
  id: number;
  content: string;
  mood: number | null;
  energy: number | null;
  gratitude: string | null;
  wins: string | null;
  challenges: string | null;
  tomorrow_intentions: string | null;
  entry_date: string;
  created_at: string;
}

const moodEmojis = ["😢", "😕", "😐", "🙂", "😊"];

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [streak, setStreak] = useState(0);
  const [stats, setStats] = useState({ total_entries: 0, avg_mood: 0, avg_energy: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [isWriting, setIsWriting] = useState(false);

  // Form state
  const [entry, setEntry] = useState({
    content: "",
    mood: 3,
    energy: 3,
    gratitude: ["", "", ""],
    wins: [""],
    challenges: "",
    tomorrow_intentions: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    loadEntryForDate(selectedDate);
  }, [selectedDate]);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/journal");
      const data = await res.json();
      setEntries(data.entries || []);
      setStreak(data.streak || 0);
      setStats(data.stats || { total_entries: 0, avg_mood: 0, avg_energy: 0 });
    } catch (error) {
      console.error("Error fetching journal data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadEntryForDate = async (date: string) => {
    try {
      const res = await fetch(`/api/journal?date=${date}`);
      const data = await res.json();

      if (data.entry) {
        setEntry({
          content: data.entry.content || "",
          mood: data.entry.mood || 3,
          energy: data.entry.energy || 3,
          gratitude: data.entry.gratitude ? JSON.parse(data.entry.gratitude) : ["", "", ""],
          wins: data.entry.wins ? JSON.parse(data.entry.wins) : [""],
          challenges: data.entry.challenges || "",
          tomorrow_intentions: data.entry.tomorrow_intentions || "",
        });
        setIsWriting(true);
      } else {
        setEntry({
          content: "",
          mood: 3,
          energy: 3,
          gratitude: ["", "", ""],
          wins: [""],
          challenges: "",
          tomorrow_intentions: "",
        });
        setIsWriting(false);
      }
    } catch (error) {
      console.error("Error loading entry:", error);
    }
  };

  const handleSave = async () => {
    if (!entry.content.trim()) {
      toast.error("Please write something in your journal");
      return;
    }

    try {
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...entry,
          gratitude: entry.gratitude.filter(g => g.trim()),
          wins: entry.wins.filter(w => w.trim()),
          entry_date: selectedDate,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(data.updated ? "Entry updated!" : `Entry saved! +${data.xpEarned} XP`);
        fetchData();
        setIsWriting(true);
      }
    } catch (error) {
      toast.error("Failed to save entry");
    }
  };

  const navigateDate = (direction: "prev" | "next") => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + (direction === "next" ? 1 : -1));
    const newDate = current.toISOString().split("T")[0];
    const today = new Date().toISOString().split("T")[0];
    if (newDate <= today) {
      setSelectedDate(newDate);
    }
  };

  const updateGratitude = (index: number, value: string) => {
    const newGratitude = [...entry.gratitude];
    newGratitude[index] = value;
    setEntry({ ...entry, gratitude: newGratitude });
  };

  const updateWins = (index: number, value: string) => {
    const newWins = [...entry.wins];
    newWins[index] = value;
    setEntry({ ...entry, wins: newWins });
  };

  const addWin = () => {
    setEntry({ ...entry, wins: [...entry.wins, ""] });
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
            <PenLine className="h-7 w-7 text-violet-500" />
            Journal
          </h1>
          <p className="text-muted-foreground">Reflect on your day</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2">
            <Flame className={`h-5 w-5 ${streak > 0 ? "text-orange-500" : "text-muted-foreground"}`} />
            <span className="font-medium">{streak} day streak</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <PenLine className="h-8 w-8 text-violet-500" />
              <div>
                <p className="text-2xl font-bold">{stats.total_entries}</p>
                <p className="text-sm text-muted-foreground">Total Entries</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{moodEmojis[Math.round(stats.avg_mood || 3) - 1]}</span>
              <div>
                <p className="text-2xl font-bold">{stats.avg_mood || "-"}/5</p>
                <p className="text-sm text-muted-foreground">Avg Mood</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Flame className="h-8 w-8 text-orange-500" />
              <div>
                <p className="text-2xl font-bold">{streak}</p>
                <p className="text-sm text-muted-foreground">Day Streak</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Date Navigation */}
      <Card>
        <CardContent className="py-3">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={() => navigateDate("prev")}>
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <span className="font-medium">
                {new Date(selectedDate).toLocaleDateString("en-IN", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
              {selectedDate === new Date().toISOString().split("T")[0] && (
                <Badge variant="outline">Today</Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigateDate("next")}
              disabled={selectedDate === new Date().toISOString().split("T")[0]}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Journal Entry Form */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Main Content */}
          <Card>
            <CardHeader>
              <CardTitle>What&apos;s on your mind?</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Write about your day, thoughts, feelings..."
                className="min-h-[200px]"
                value={entry.content}
                onChange={(e) => setEntry({ ...entry, content: e.target.value })}
              />
            </CardContent>
          </Card>

          {/* Gratitude */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-yellow-500" />
                Gratitude (3 things)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {entry.gratitude.map((g, i) => (
                <Input
                  key={i}
                  placeholder={`I'm grateful for...`}
                  value={g}
                  onChange={(e) => updateGratitude(i, e.target.value)}
                />
              ))}
            </CardContent>
          </Card>

          {/* Wins */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-green-500" />
                Today&apos;s Wins
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {entry.wins.map((w, i) => (
                <Input
                  key={i}
                  placeholder="What went well today?"
                  value={w}
                  onChange={(e) => updateWins(i, e.target.value)}
                />
              ))}
              <Button variant="outline" size="sm" onClick={addWin}>
                <Plus className="h-4 w-4 mr-2" />
                Add Win
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Mood & Energy */}
          <Card>
            <CardHeader>
              <CardTitle>How do you feel?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="flex items-center gap-2 mb-3">
                  Mood <span className="text-2xl">{moodEmojis[entry.mood - 1]}</span>
                </Label>
                <Slider
                  value={[entry.mood]}
                  min={1}
                  max={5}
                  step={1}
                  onValueChange={([v]) => setEntry({ ...entry, mood: v })}
                />
              </div>
              <div>
                <Label className="mb-3 block">Energy ({entry.energy}/5)</Label>
                <Slider
                  value={[entry.energy]}
                  min={1}
                  max={5}
                  step={1}
                  onValueChange={([v]) => setEntry({ ...entry, energy: v })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Challenges */}
          <Card>
            <CardHeader>
              <CardTitle>Challenges</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="What was difficult today?"
                value={entry.challenges}
                onChange={(e) => setEntry({ ...entry, challenges: e.target.value })}
              />
            </CardContent>
          </Card>

          {/* Tomorrow */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-500" />
                Tomorrow&apos;s Intentions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="What do you want to accomplish tomorrow?"
                value={entry.tomorrow_intentions}
                onChange={(e) => setEntry({ ...entry, tomorrow_intentions: e.target.value })}
              />
            </CardContent>
          </Card>

          {/* Save Button */}
          <Button className="w-full" size="lg" onClick={handleSave}>
            <Save className="h-5 w-5 mr-2" />
            {isWriting ? "Update Entry" : "Save Entry"}
          </Button>
        </div>
      </div>

      {/* Recent Entries */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Entries</CardTitle>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No journal entries yet. Start writing!
            </p>
          ) : (
            <div className="space-y-3">
              {entries.slice(0, 5).map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => setSelectedDate(e.entry_date)}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{moodEmojis[(e.mood || 3) - 1]}</span>
                    <div>
                      <p className="font-medium">
                        {new Date(e.entry_date).toLocaleDateString("en-IN", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-1">
                        {e.content.substring(0, 100)}...
                      </p>
                    </div>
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
