"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  FlaskConical,
  Plus,
  RefreshCw,
  Trash2,
  Play,
  Pause,
  CheckCircle,
  Clock,
  TrendingUp,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";

interface Experiment {
  id: number;
  title: string;
  hypothesis: string | null;
  category: string;
  variables: string | null;
  control: string | null;
  duration_days: number;
  start_date: string | null;
  end_date: string | null;
  status: string;
  results: string | null;
  conclusion: string | null;
  created_at: string;
}

interface Stats {
  total: number;
  planned: number;
  active: number;
  completed: number;
  paused: number;
}

const statusColors: Record<string, string> = {
  planned: "bg-gray-500/10 text-gray-500 border-gray-500/20",
  active: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  completed: "bg-green-500/10 text-green-500 border-green-500/20",
  paused: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  failed: "bg-red-500/10 text-red-500 border-red-500/20",
};

const categories = [
  { value: "lifestyle", label: "Lifestyle" },
  { value: "diet", label: "Diet & Nutrition" },
  { value: "fitness", label: "Fitness" },
  { value: "sleep", label: "Sleep" },
  { value: "productivity", label: "Productivity" },
  { value: "mental", label: "Mental Health" },
  { value: "habits", label: "Habits" },
  { value: "other", label: "Other" },
];

export default function ExperimentsPage() {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, planned: 0, active: 0, completed: 0, paused: 0 });
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedExperiment, setSelectedExperiment] = useState<Experiment | null>(null);

  const [newExperiment, setNewExperiment] = useState({
    title: "",
    hypothesis: "",
    category: "lifestyle",
    variables: "",
    control: "",
    duration_days: "14",
    start_date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/experiments");
      const data = await res.json();
      setExperiments(data.experiments || []);
      setStats(data.stats || { total: 0, planned: 0, active: 0, completed: 0, paused: 0 });
    } catch (error) {
      console.error("Error fetching experiments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newExperiment.title.trim()) {
      toast.error("Title is required");
      return;
    }

    try {
      const res = await fetch("/api/experiments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newExperiment,
          duration_days: parseInt(newExperiment.duration_days) || 14,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Experiment created! +${data.xpEarned} XP`);
        setAddDialogOpen(false);
        setNewExperiment({
          title: "",
          hypothesis: "",
          category: "lifestyle",
          variables: "",
          control: "",
          duration_days: "14",
          start_date: new Date().toISOString().split("T")[0],
        });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to create experiment");
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      const updates: Record<string, string> = { status };

      if (status === "active" && !experiments.find((e) => e.id === id)?.start_date) {
        updates.start_date = new Date().toISOString().split("T")[0];
      }
      if (status === "completed") {
        updates.end_date = new Date().toISOString().split("T")[0];
      }

      const res = await fetch("/api/experiments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });

      if (res.ok) {
        const data = await res.json();
        const msg = data.xpEarned ? `Status updated! +${data.xpEarned} XP` : "Status updated";
        toast.success(msg);
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/experiments?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Experiment deleted");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const getDaysRemaining = (exp: Experiment) => {
    if (!exp.start_date || exp.status !== "active") return null;
    const start = new Date(exp.start_date);
    const end = new Date(start.getTime() + exp.duration_days * 24 * 60 * 60 * 1000);
    const now = new Date();
    const remaining = Math.ceil((end.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
    return remaining > 0 ? remaining : 0;
  };

  const getProgress = (exp: Experiment) => {
    if (!exp.start_date) return 0;
    const start = new Date(exp.start_date);
    const now = new Date();
    const elapsed = Math.floor((now.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
    return Math.min(Math.round((elapsed / exp.duration_days) * 100), 100);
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
            <FlaskConical className="h-7 w-7 text-purple-500" />
            Experiments
          </h1>
          <p className="text-muted-foreground">Test hypotheses and track results</p>
        </div>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Experiment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Experiment</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <Label>Title *</Label>
                  <Input
                    placeholder="e.g., Cold Showers for 30 Days"
                    value={newExperiment.title}
                    onChange={(e) => setNewExperiment({ ...newExperiment, title: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Hypothesis</Label>
                  <Textarea
                    placeholder="What do you expect to happen?"
                    value={newExperiment.hypothesis}
                    onChange={(e) => setNewExperiment({ ...newExperiment, hypothesis: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Variables to Track</Label>
                  <Input
                    placeholder="e.g., Energy, Mood, Alertness"
                    value={newExperiment.variables}
                    onChange={(e) => setNewExperiment({ ...newExperiment, variables: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <Label>Category</Label>
                  <Select
                    value={newExperiment.category}
                    onValueChange={(v) => setNewExperiment({ ...newExperiment, category: v })}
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
                  <Label>Control (What you&apos;re changing from)</Label>
                  <Input
                    placeholder="e.g., Regular hot showers"
                    value={newExperiment.control}
                    onChange={(e) => setNewExperiment({ ...newExperiment, control: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Duration (days)</Label>
                    <Input
                      type="number"
                      value={newExperiment.duration_days}
                      onChange={(e) => setNewExperiment({ ...newExperiment, duration_days: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={newExperiment.start_date}
                      onChange={(e) => setNewExperiment({ ...newExperiment, start_date: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <Button className="w-full mt-4" onClick={handleAdd}>Start Experiment</Button>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold">{stats.total}</p>
            <p className="text-sm text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-gray-500">{stats.planned}</p>
            <p className="text-sm text-muted-foreground">Planned</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-blue-500">{stats.active}</p>
            <p className="text-sm text-muted-foreground">Active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-green-500">{stats.completed}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-yellow-500">{stats.paused}</p>
            <p className="text-sm text-muted-foreground">Paused</p>
          </CardContent>
        </Card>
      </div>

      {/* Experiments List */}
      {experiments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FlaskConical className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No experiments yet</h3>
            <p className="text-muted-foreground">Start testing hypotheses!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {experiments.map((exp) => {
            const daysRemaining = getDaysRemaining(exp);
            const progress = getProgress(exp);

            return (
              <Card key={exp.id} className="hover:border-purple-500/50 transition-colors">
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="outline" className={statusColors[exp.status]}>
                      {exp.status}
                    </Badge>
                    <Badge variant="outline">{exp.category}</Badge>
                  </div>
                  <h3 className="font-bold text-lg mb-2">{exp.title}</h3>
                  {exp.hypothesis && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {exp.hypothesis}
                    </p>
                  )}

                  {exp.status === "active" && (
                    <div className="mb-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-500 rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      {daysRemaining !== null && (
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {daysRemaining} days remaining
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                    <Calendar className="h-4 w-4" />
                    {exp.duration_days} days
                    {exp.start_date && (
                      <span>
                        • Started{" "}
                        {new Date(exp.start_date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Select value={exp.status} onValueChange={(v) => handleStatusChange(exp.id, v)}>
                      <SelectTrigger className="flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="planned">Planned</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="paused">Paused</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-red-500"
                      onClick={() => handleDelete(exp.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
