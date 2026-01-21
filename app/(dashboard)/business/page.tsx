"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Lightbulb,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Target,
  Users,
  DollarSign,
} from "lucide-react";
import { toast } from "sonner";

interface BusinessIdea {
  id: number;
  title: string;
  description: string | null;
  problem: string | null;
  solution: string | null;
  target_market: string | null;
  revenue_model: string | null;
  category: string;
  potential_score: number;
  status: string;
  created_at: string;
}

const statusColors: Record<string, string> = {
  raw: "bg-gray-500/10 text-gray-500 border-gray-500/20",
  researching: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  validated: "bg-green-500/10 text-green-500 border-green-500/20",
  started: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  dropped: "bg-red-500/10 text-red-500 border-red-500/20",
};

export default function BusinessPage() {
  const [ideas, setIdeas] = useState<BusinessIdea[]>([]);
  const [stats, setStats] = useState({ total: 0, raw: 0, researching: 0, validated: 0, started: 0 });
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState<BusinessIdea | null>(null);

  const [newIdea, setNewIdea] = useState({
    title: "",
    description: "",
    problem: "",
    solution: "",
    target_market: "",
    revenue_model: "",
    category: "online",
    potential_score: 5,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/business");
      const data = await res.json();
      setIdeas(data.ideas || []);
      setStats(data.stats || { total: 0, raw: 0, researching: 0, validated: 0, started: 0 });
    } catch (error) {
      console.error("Error fetching business ideas:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newIdea.title.trim()) {
      toast.error("Title is required");
      return;
    }

    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newIdea),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Idea saved! +${data.xpEarned} XP`);
        setAddDialogOpen(false);
        setNewIdea({
          title: "",
          description: "",
          problem: "",
          solution: "",
          target_market: "",
          revenue_model: "",
          category: "online",
          potential_score: 5,
        });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to save idea");
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      const res = await fetch("/api/business", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });

      if (res.ok) {
        toast.success("Status updated");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/business?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Idea deleted");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to delete idea");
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
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl flex items-center gap-2">
            <Lightbulb className="h-7 w-7 text-yellow-500" />
            Business Ideas
          </h1>
          <p className="text-muted-foreground">Capture and develop your ideas</p>
        </div>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Idea
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Capture New Idea</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <Label>Title *</Label>
                  <Input
                    placeholder="Idea name"
                    value={newIdea.title}
                    onChange={(e) => setNewIdea({ ...newIdea, title: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Problem</Label>
                  <Textarea
                    placeholder="What problem does this solve?"
                    value={newIdea.problem}
                    onChange={(e) => setNewIdea({ ...newIdea, problem: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Solution</Label>
                  <Textarea
                    placeholder="How does your idea solve it?"
                    value={newIdea.solution}
                    onChange={(e) => setNewIdea({ ...newIdea, solution: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <Label>Target Market</Label>
                  <Input
                    placeholder="Who is this for?"
                    value={newIdea.target_market}
                    onChange={(e) => setNewIdea({ ...newIdea, target_market: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Revenue Model</Label>
                  <Input
                    placeholder="How will it make money?"
                    value={newIdea.revenue_model}
                    onChange={(e) => setNewIdea({ ...newIdea, revenue_model: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select
                    value={newIdea.category}
                    onValueChange={(v) => setNewIdea({ ...newIdea, category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online</SelectItem>
                      <SelectItem value="offline">Offline</SelectItem>
                      <SelectItem value="service">Service</SelectItem>
                      <SelectItem value="product">Product</SelectItem>
                      <SelectItem value="saas">SaaS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Potential Score ({newIdea.potential_score}/10)</Label>
                  <Slider
                    value={[newIdea.potential_score]}
                    min={1}
                    max={10}
                    step={1}
                    onValueChange={([v]) => setNewIdea({ ...newIdea, potential_score: v })}
                    className="mt-2"
                  />
                </div>
              </div>
            </div>
            <Button className="w-full mt-4" onClick={handleAdd}>Save Idea</Button>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold">{stats.total}</p>
            <p className="text-sm text-muted-foreground">Total Ideas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-gray-500">{stats.raw}</p>
            <p className="text-sm text-muted-foreground">Raw</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-blue-500">{stats.researching}</p>
            <p className="text-sm text-muted-foreground">Researching</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-green-500">{stats.validated}</p>
            <p className="text-sm text-muted-foreground">Validated</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-purple-500">{stats.started}</p>
            <p className="text-sm text-muted-foreground">Started</p>
          </CardContent>
        </Card>
      </div>

      {/* Ideas List */}
      {ideas.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Lightbulb className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No ideas yet</h3>
            <p className="text-muted-foreground">Start capturing your business ideas!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ideas.map((idea) => (
            <Card key={idea.id} className="hover:border-yellow-500/50 transition-colors">
              <CardContent className="pt-4">
                <div className="flex items-start justify-between mb-2">
                  <Badge variant="outline" className={statusColors[idea.status]}>
                    {idea.status}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-yellow-500" />
                    <span className="font-medium">{idea.potential_score}/10</span>
                  </div>
                </div>
                <h3 className="font-bold text-lg">{idea.title}</h3>
                {idea.problem && (
                  <div className="mt-2">
                    <p className="text-xs text-muted-foreground">Problem:</p>
                    <p className="text-sm line-clamp-2">{idea.problem}</p>
                  </div>
                )}
                {idea.target_market && (
                  <div className="flex items-center gap-1 mt-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    {idea.target_market}
                  </div>
                )}
                {idea.revenue_model && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <DollarSign className="h-4 w-4" />
                    {idea.revenue_model}
                  </div>
                )}
                <div className="flex gap-2 mt-4">
                  <Select
                    value={idea.status}
                    onValueChange={(v) => handleStatusChange(idea.id, v)}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="raw">Raw</SelectItem>
                      <SelectItem value="researching">Researching</SelectItem>
                      <SelectItem value="validated">Validated</SelectItem>
                      <SelectItem value="started">Started</SelectItem>
                      <SelectItem value="dropped">Dropped</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-red-500"
                    onClick={() => handleDelete(idea.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
