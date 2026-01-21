"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Settings,
  User,
  Trophy,
  Download,
  Trash2,
  RefreshCw,
  Save,
  Shield,
  Zap,
  Target,
  Award,
} from "lucide-react";
import { toast } from "sonner";

interface Profile {
  id: number;
  name: string | null;
  age: number | null;
  gender: string | null;
  height_cm: number | null;
  current_weight: number | null;
  target_weight: number | null;
  activity_level: string | null;
  diet_type: string | null;
  wake_time: string | null;
  sleep_time: string | null;
  timezone: string;
  primary_goal: string | null;
  motivation: string | null;
}

interface Stats {
  xp: number;
  level: number;
  coins: number;
  current_streak: number;
  best_streak: number;
  total_perfect_days: number;
}

interface Achievement {
  id: number;
  code: string;
  name: string;
  description: string;
  icon: string;
  xp_reward: number;
  rarity: string;
  unlocked: number;
}

const rarityColors: Record<string, string> = {
  common: "border-gray-500/30 bg-gray-500/5",
  rare: "border-blue-500/30 bg-blue-500/5",
  epic: "border-purple-500/30 bg-purple-500/5",
  legendary: "border-yellow-500/30 bg-yellow-500/5",
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    height_cm: "",
    current_weight: "",
    target_weight: "",
    activity_level: "",
    diet_type: "",
    wake_time: "",
    sleep_time: "",
    timezone: "Asia/Kolkata",
    primary_goal: "",
    motivation: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [settingsRes, achievementsRes] = await Promise.all([
        fetch("/api/settings"),
        fetch("/api/settings?type=achievements"),
      ]);

      const settingsData = await settingsRes.json();
      const achievementsData = await achievementsRes.json();

      setProfile(settingsData.profile);
      setStats(settingsData.stats);
      setAchievements(achievementsData.achievements || []);

      if (settingsData.profile) {
        const p = settingsData.profile;
        setFormData({
          name: p.name || "",
          age: p.age?.toString() || "",
          gender: p.gender || "",
          height_cm: p.height_cm?.toString() || "",
          current_weight: p.current_weight?.toString() || "",
          target_weight: p.target_weight?.toString() || "",
          activity_level: p.activity_level || "",
          diet_type: p.diet_type || "",
          wake_time: p.wake_time || "",
          sleep_time: p.sleep_time || "",
          timezone: p.timezone || "Asia/Kolkata",
          primary_goal: p.primary_goal || "",
          motivation: p.motivation || "",
        });
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "profile",
          ...formData,
          age: parseInt(formData.age) || null,
          height_cm: parseFloat(formData.height_cm) || null,
          current_weight: parseFloat(formData.current_weight) || null,
          target_weight: parseFloat(formData.target_weight) || null,
        }),
      });

      if (res.ok) {
        toast.success("Profile saved!");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "export" }),
      });

      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `life-os-export-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported!");
    } catch (error) {
      toast.error("Failed to export data");
    }
  };

  const handleResetStats = async () => {
    try {
      await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "reset_stats" }),
      });
      toast.success("Stats reset!");
      fetchData();
    } catch (error) {
      toast.error("Failed to reset stats");
    }
  };

  const handleDeleteAllData = async () => {
    try {
      await fetch("/api/settings?type=all_data", { method: "DELETE" });
      toast.success("All data deleted!");
      fetchData();
    } catch (error) {
      toast.error("Failed to delete data");
    }
  };

  const getXPForNextLevel = () => {
    if (!stats) return 100;
    return (stats.level) * 100;
  };

  const getXPProgress = () => {
    if (!stats) return 0;
    const currentLevelXP = (stats.level - 1) * 100;
    const xpInCurrentLevel = stats.xp - currentLevelXP;
    return (xpInCurrentLevel / 100) * 100;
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
          <Settings className="h-7 w-7 text-gray-500" />
          Settings
        </h1>
        <p className="text-muted-foreground">Manage your profile and preferences</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile" className="gap-2">
            <User className="h-4 w-4" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="achievements" className="gap-2">
            <Trophy className="h-4 w-4" />
            Achievements
          </TabsTrigger>
          <TabsTrigger value="data" className="gap-2">
            <Shield className="h-4 w-4" />
            Data
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-4">
          {/* Stats Overview */}
          {stats && (
            <Card className="bg-gradient-to-br from-primary/10 to-purple-500/10 border-primary/20">
              <CardContent className="pt-6">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
                      <span className="text-3xl font-bold">{stats.level}</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-xl">{profile?.name || "Life OS User"}</h3>
                      <p className="text-muted-foreground">Level {stats.level}</p>
                    </div>
                  </div>
                  <div className="flex-1 w-full md:w-auto">
                    <div className="flex justify-between text-sm mb-1">
                      <span>{stats.xp} XP</span>
                      <span>{getXPForNextLevel()} XP</span>
                    </div>
                    <div className="h-3 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${getXPProgress()}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold">{stats.current_streak}</p>
                      <p className="text-xs text-muted-foreground">Streak</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.best_streak}</p>
                      <p className="text-xs text-muted-foreground">Best</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.total_perfect_days}</p>
                      <p className="text-xs text-muted-foreground">Perfect</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Profile Form */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Update your profile details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <Label>Age</Label>
                  <Input
                    type="number"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    placeholder="Your age"
                  />
                </div>
                <div>
                  <Label>Gender</Label>
                  <Select value={formData.gender} onValueChange={(v) => setFormData({ ...formData, gender: v })}>
                    <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Height (cm)</Label>
                  <Input
                    type="number"
                    value={formData.height_cm}
                    onChange={(e) => setFormData({ ...formData, height_cm: e.target.value })}
                    placeholder="Height in cm"
                  />
                </div>
                <div>
                  <Label>Current Weight (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.current_weight}
                    onChange={(e) => setFormData({ ...formData, current_weight: e.target.value })}
                    placeholder="Current weight"
                  />
                </div>
                <div>
                  <Label>Target Weight (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.target_weight}
                    onChange={(e) => setFormData({ ...formData, target_weight: e.target.value })}
                    placeholder="Target weight"
                  />
                </div>
                <div>
                  <Label>Activity Level</Label>
                  <Select value={formData.activity_level} onValueChange={(v) => setFormData({ ...formData, activity_level: v })}>
                    <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sedentary">Sedentary</SelectItem>
                      <SelectItem value="light">Lightly Active</SelectItem>
                      <SelectItem value="moderate">Moderately Active</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="very_active">Very Active</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Diet Type</Label>
                  <Select value={formData.diet_type} onValueChange={(v) => setFormData({ ...formData, diet_type: v })}>
                    <SelectTrigger><SelectValue placeholder="Select diet" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="vegetarian">Vegetarian</SelectItem>
                      <SelectItem value="non_vegetarian">Non-Vegetarian</SelectItem>
                      <SelectItem value="vegan">Vegan</SelectItem>
                      <SelectItem value="eggetarian">Eggetarian</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Wake Time</Label>
                  <Input
                    type="time"
                    value={formData.wake_time}
                    onChange={(e) => setFormData({ ...formData, wake_time: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Sleep Time</Label>
                  <Input
                    type="time"
                    value={formData.sleep_time}
                    onChange={(e) => setFormData({ ...formData, sleep_time: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Primary Goal</Label>
                <Input
                  value={formData.primary_goal}
                  onChange={(e) => setFormData({ ...formData, primary_goal: e.target.value })}
                  placeholder="What's your main goal?"
                />
              </div>
              <div>
                <Label>Motivation</Label>
                <Input
                  value={formData.motivation}
                  onChange={(e) => setFormData({ ...formData, motivation: e.target.value })}
                  placeholder="Why do you want to achieve this?"
                />
              </div>
              <Button onClick={handleSaveProfile} disabled={saving} className="w-full">
                {saving ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save Profile
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Achievements Tab */}
        <TabsContent value="achievements" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
                Achievements
              </CardTitle>
              <CardDescription>
                {achievements.filter((a) => a.unlocked).length} of {achievements.length} unlocked
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {achievements.map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      achievement.unlocked
                        ? rarityColors[achievement.rarity]
                        : "border-muted bg-muted/30 opacity-50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        achievement.unlocked ? "bg-primary/20" : "bg-muted"
                      }`}>
                        <Award className={`h-5 w-5 ${achievement.unlocked ? "text-primary" : "text-muted-foreground"}`} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">{achievement.name}</h4>
                        <p className="text-xs text-muted-foreground">{achievement.description}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-yellow-500">+{achievement.xp_reward} XP</span>
                          <span className="text-xs capitalize text-muted-foreground">{achievement.rarity}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Tab */}
        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Export Data</CardTitle>
              <CardDescription>Download all your Life OS data as JSON</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleExport} variant="outline" className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Export All Data
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reset Progress</CardTitle>
              <CardDescription>Reset your XP, level, and streaks (keeps data)</CardDescription>
            </CardHeader>
            <CardContent>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reset Stats
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Reset Stats?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will reset your XP, level, coins, and streaks to zero. Your data (habits, goals, etc.) will be preserved.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleResetStats}>Reset</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>

          <Card className="border-red-500/20">
            <CardHeader>
              <CardTitle className="text-red-500">Danger Zone</CardTitle>
              <CardDescription>Permanently delete all your data</CardDescription>
            </CardHeader>
            <CardContent>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="w-full">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete All Data
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete All Data?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete all your habits, goals, journal entries, workout logs, and all other data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteAllData} className="bg-red-500 hover:bg-red-600">
                      Delete Everything
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
