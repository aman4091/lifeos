"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  Scale,
  Plus,
  TrendingDown,
  TrendingUp,
  Target,
  Calendar,
  Minus,
  Trophy,
  Flame,
} from "lucide-react";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { format, parseISO } from "date-fns";

interface WeightEntry {
  id: number;
  weight: number;
  body_fat_percent: number | null;
  notes: string | null;
  logged_at: string;
}

interface WeightStats {
  min_weight: number;
  max_weight: number;
  avg_weight: number;
  total_entries: number;
  totalChange: number;
}

export default function WeightPage() {
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [stats, setStats] = useState<WeightStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [timeRange, setTimeRange] = useState("30");
  const [targetWeight, setTargetWeight] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    weight: "",
    body_fat_percent: "",
    notes: "",
  });

  const fetchWeights = async () => {
    try {
      const res = await fetch(`/api/weight?days=${timeRange}`);
      const data = await res.json();
      setWeights(data.weights);
      setStats(data.stats);
    } catch (error) {
      console.error("Error fetching weights:", error);
      toast.error("Failed to load weight data");
    } finally {
      setLoading(false);
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/profile");
      const data = await res.json();
      setTargetWeight(data.target_weight);
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  useEffect(() => {
    fetchWeights();
    fetchProfile();
  }, [timeRange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.weight) {
      toast.error("Please enter your weight");
      return;
    }

    try {
      const res = await fetch("/api/weight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weight: parseFloat(formData.weight),
          body_fat_percent: formData.body_fat_percent ? parseFloat(formData.body_fat_percent) : null,
          notes: formData.notes || null,
        }),
      });

      if (res.ok) {
        toast.success("Weight logged successfully! +10 XP");
        setFormData({ weight: "", body_fat_percent: "", notes: "" });
        setDialogOpen(false);
        fetchWeights();
      } else {
        toast.error("Failed to log weight");
      }
    } catch (error) {
      console.error("Error logging weight:", error);
      toast.error("Failed to log weight");
    }
  };

  const chartData = [...weights]
    .reverse()
    .map((w) => ({
      date: format(parseISO(w.logged_at), "MMM d"),
      weight: w.weight,
      fullDate: format(parseISO(w.logged_at), "PPP"),
    }));

  const latestWeight = weights[0]?.weight;
  const previousWeight = weights[1]?.weight;
  const dailyChange = latestWeight && previousWeight ? latestWeight - previousWeight : null;

  const progressToGoal = latestWeight && targetWeight && stats
    ? ((stats.totalChange * -1) / (weights[weights.length - 1]?.weight - targetWeight)) * 100
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Weight Tracking</h1>
          <p className="text-muted-foreground">Track your weight loss journey</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Log Weight
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log Today&apos;s Weight</DialogTitle>
              <DialogDescription>
                Track your progress by logging your weight daily
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  placeholder="e.g., 75.5"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  autoFocus
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="body_fat">Body Fat % (optional)</Label>
                <Input
                  id="body_fat"
                  type="number"
                  step="0.1"
                  placeholder="e.g., 25"
                  value={formData.body_fat_percent}
                  onChange={(e) => setFormData({ ...formData, body_fat_percent: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="How are you feeling? Any observations?"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>

              <Button type="submit" className="w-full">
                <Scale className="h-4 w-4 mr-2" />
                Log Weight
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Current Weight</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {latestWeight ? `${latestWeight} kg` : "—"}
            </div>
            {dailyChange !== null && (
              <div className="flex items-center gap-1 text-sm mt-1">
                {dailyChange < 0 ? (
                  <TrendingDown className="h-4 w-4 text-green-500" />
                ) : dailyChange > 0 ? (
                  <TrendingUp className="h-4 w-4 text-red-500" />
                ) : (
                  <Minus className="h-4 w-4 text-muted-foreground" />
                )}
                <span className={dailyChange < 0 ? "text-green-500" : dailyChange > 0 ? "text-red-500" : ""}>
                  {dailyChange > 0 ? "+" : ""}{dailyChange.toFixed(1)} kg from yesterday
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Target Weight</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {targetWeight ? `${targetWeight} kg` : "—"}
            </div>
            {latestWeight && targetWeight && (
              <p className="text-sm text-muted-foreground mt-1">
                {(latestWeight - targetWeight).toFixed(1)} kg to go
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Change</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.totalChange !== undefined ? (
                <span className={stats.totalChange < 0 ? "text-green-500" : stats.totalChange > 0 ? "text-red-500" : ""}>
                  {stats.totalChange > 0 ? "+" : ""}{stats.totalChange.toFixed(1)} kg
                </span>
              ) : "—"}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Since you started
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Entries</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.total_entries || 0}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Total weight logs
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Weight Trend</CardTitle>
              <CardDescription>Your weight over time</CardDescription>
            </div>
            <Tabs value={timeRange} onValueChange={setTimeRange}>
              <TabsList>
                <TabsTrigger value="7">7D</TabsTrigger>
                <TabsTrigger value="30">30D</TabsTrigger>
                <TabsTrigger value="90">90D</TabsTrigger>
                <TabsTrigger value="365">1Y</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-[300px] flex items-center justify-center">
              <p className="text-muted-foreground">Loading...</p>
            </div>
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  domain={["dataMin - 2", "dataMax + 2"]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))" }}
                />
                {targetWeight && (
                  <ReferenceLine
                    y={targetWeight}
                    stroke="hsl(var(--chart-2))"
                    strokeDasharray="5 5"
                    label={{ value: "Target", position: "right", fill: "hsl(var(--chart-2))" }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="hsl(var(--chart-1))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--chart-1))", strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex flex-col items-center justify-center gap-4">
              <Scale className="h-12 w-12 text-muted-foreground" />
              <div className="text-center">
                <p className="text-muted-foreground">No weight data yet</p>
                <p className="text-sm text-muted-foreground">Start logging your weight to see your progress</p>
              </div>
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Log Your First Weight
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Entries */}
      {weights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Entries</CardTitle>
            <CardDescription>Your latest weight logs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {weights.slice(0, 10).map((entry, index) => {
                const prevWeight = weights[index + 1]?.weight;
                const change = prevWeight ? entry.weight - prevWeight : null;

                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
                        <Scale className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium">{entry.weight} kg</p>
                        <p className="text-sm text-muted-foreground">
                          {format(parseISO(entry.logged_at), "PPP")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {change !== null && (
                        <Badge
                          variant={change < 0 ? "default" : change > 0 ? "destructive" : "secondary"}
                          className="gap-1"
                        >
                          {change < 0 ? (
                            <TrendingDown className="h-3 w-3" />
                          ) : change > 0 ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <Minus className="h-3 w-3" />
                          )}
                          {change > 0 ? "+" : ""}{change.toFixed(1)} kg
                        </Badge>
                      )}
                      {entry.body_fat_percent && (
                        <Badge variant="outline">{entry.body_fat_percent}% BF</Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
