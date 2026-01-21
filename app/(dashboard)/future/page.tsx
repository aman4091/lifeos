"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Compass,
  Plus,
  RefreshCw,
  Trash2,
  Plane,
  Star,
  MapPin,
  Calendar,
  Rocket,
  CheckCircle,
  IndianRupee,
} from "lucide-react";
import { toast } from "sonner";

interface FuturePlan {
  id: number;
  title: string;
  category: string;
  timeframe: string;
  description: string | null;
  milestones: string | null;
  status: string;
  created_at: string;
}

interface TravelItem {
  id: number;
  destination: string;
  country: string | null;
  type: string;
  priority: number;
  estimated_budget: number | null;
  best_time: string | null;
  notes: string | null;
  status: string;
  visited_at: string | null;
}

interface ExperienceItem {
  id: number;
  title: string;
  category: string;
  priority: number;
  estimated_cost: number | null;
  notes: string | null;
  status: string;
  completed_at: string | null;
}

const timeframes = [
  { value: "1_month", label: "1 Month" },
  { value: "3_months", label: "3 Months" },
  { value: "6_months", label: "6 Months" },
  { value: "1_year", label: "1 Year" },
  { value: "5_years", label: "5 Years" },
  { value: "lifetime", label: "Lifetime" },
];

const planCategories = [
  { value: "career", label: "Career" },
  { value: "finance", label: "Finance" },
  { value: "health", label: "Health" },
  { value: "relationships", label: "Relationships" },
  { value: "skills", label: "Skills" },
  { value: "personal", label: "Personal" },
];

const statusColors: Record<string, string> = {
  active: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  achieved: "bg-green-500/10 text-green-500 border-green-500/20",
  paused: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  wishlist: "bg-gray-500/10 text-gray-500 border-gray-500/20",
  planned: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  visited: "bg-green-500/10 text-green-500 border-green-500/20",
  completed: "bg-green-500/10 text-green-500 border-green-500/20",
};

export default function FuturePage() {
  const [plans, setPlans] = useState<FuturePlan[]>([]);
  const [travel, setTravel] = useState<TravelItem[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [planStats, setPlanStats] = useState({ total: 0, active: 0, achieved: 0, paused: 0 });
  const [travelStats, setTravelStats] = useState({ total: 0, wishlist: 0, planned: 0, visited: 0 });
  const [expStats, setExpStats] = useState({ total: 0, wishlist: 0, planned: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("plans");
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const [newPlan, setNewPlan] = useState({
    title: "",
    category: "career",
    timeframe: "1_year",
    description: "",
    milestones: "",
  });

  const [newTravel, setNewTravel] = useState({
    destination: "",
    country: "",
    travelType: "adventure",
    priority: "3",
    estimated_budget: "",
    best_time: "",
    notes: "",
  });

  const [newExperience, setNewExperience] = useState({
    title: "",
    category: "adventure",
    priority: "3",
    estimated_cost: "",
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [plansRes, travelRes, expRes] = await Promise.all([
        fetch("/api/future"),
        fetch("/api/future?type=travel"),
        fetch("/api/future?type=experiences"),
      ]);

      const plansData = await plansRes.json();
      const travelData = await travelRes.json();
      const expData = await expRes.json();

      setPlans(plansData.plans || []);
      setPlanStats(plansData.stats || { total: 0, active: 0, achieved: 0, paused: 0 });

      setTravel(travelData.items || []);
      setTravelStats(travelData.stats || { total: 0, wishlist: 0, planned: 0, visited: 0 });

      setExperiences(expData.items || []);
      setExpStats(expData.stats || { total: 0, wishlist: 0, planned: 0, completed: 0 });
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPlan = async () => {
    if (!newPlan.title.trim()) {
      toast.error("Title is required");
      return;
    }

    try {
      const res = await fetch("/api/future", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPlan),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Plan created! +${data.xpEarned} XP`);
        setAddDialogOpen(false);
        setNewPlan({ title: "", category: "career", timeframe: "1_year", description: "", milestones: "" });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to create plan");
    }
  };

  const handleAddTravel = async () => {
    if (!newTravel.destination.trim()) {
      toast.error("Destination is required");
      return;
    }

    try {
      const res = await fetch("/api/future", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "travel",
          ...newTravel,
          priority: parseInt(newTravel.priority),
          estimated_budget: parseInt(newTravel.estimated_budget) || null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Destination added! +${data.xpEarned} XP`);
        setAddDialogOpen(false);
        setNewTravel({ destination: "", country: "", travelType: "adventure", priority: "3", estimated_budget: "", best_time: "", notes: "" });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to add destination");
    }
  };

  const handleAddExperience = async () => {
    if (!newExperience.title.trim()) {
      toast.error("Title is required");
      return;
    }

    try {
      const res = await fetch("/api/future", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "experience",
          ...newExperience,
          priority: parseInt(newExperience.priority),
          estimated_cost: parseInt(newExperience.estimated_cost) || null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Experience added! +${data.xpEarned} XP`);
        setAddDialogOpen(false);
        setNewExperience({ title: "", category: "adventure", priority: "3", estimated_cost: "", notes: "" });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to add experience");
    }
  };

  const handleStatusChange = async (id: number, status: string, type: string) => {
    try {
      const res = await fetch("/api/future", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, type, status }),
      });

      if (res.ok) {
        const data = await res.json();
        const msg = data.xpEarned ? `Status updated! +${data.xpEarned} XP` : "Status updated";
        toast.success(msg);
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to update");
    }
  };

  const handleDelete = async (id: number, type: string) => {
    try {
      const res = await fetch(`/api/future?id=${id}&type=${type}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Deleted");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const getTimeframeLabel = (tf: string) => {
    return timeframes.find((t) => t.value === tf)?.label || tf;
  };

  const getPriorityStars = (priority: number) => {
    return Array(5 - priority + 1).fill("★").join("");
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
            <Compass className="h-7 w-7 text-indigo-500" />
            Future Plans
          </h1>
          <p className="text-muted-foreground">Dream big, plan ahead</p>
        </div>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add New
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {activeTab === "plans" && "Add Future Plan"}
                {activeTab === "travel" && "Add Travel Destination"}
                {activeTab === "experiences" && "Add Bucket List Experience"}
              </DialogTitle>
            </DialogHeader>

            {activeTab === "plans" && (
              <div className="space-y-4">
                <div>
                  <Label>Title *</Label>
                  <Input
                    placeholder="e.g., Become CTO of a startup"
                    value={newPlan.title}
                    onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Category</Label>
                    <Select value={newPlan.category} onValueChange={(v) => setNewPlan({ ...newPlan, category: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {planCategories.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Timeframe</Label>
                    <Select value={newPlan.timeframe} onValueChange={(v) => setNewPlan({ ...newPlan, timeframe: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {timeframes.map((tf) => (
                          <SelectItem key={tf.value} value={tf.value}>{tf.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Describe your vision..."
                    value={newPlan.description}
                    onChange={(e) => setNewPlan({ ...newPlan, description: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Milestones</Label>
                  <Textarea
                    placeholder="Key milestones to achieve..."
                    value={newPlan.milestones}
                    onChange={(e) => setNewPlan({ ...newPlan, milestones: e.target.value })}
                  />
                </div>
                <Button className="w-full" onClick={handleAddPlan}>Create Plan</Button>
              </div>
            )}

            {activeTab === "travel" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Destination *</Label>
                    <Input
                      placeholder="e.g., Bali"
                      value={newTravel.destination}
                      onChange={(e) => setNewTravel({ ...newTravel, destination: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Country</Label>
                    <Input
                      placeholder="e.g., Indonesia"
                      value={newTravel.country}
                      onChange={(e) => setNewTravel({ ...newTravel, country: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Type</Label>
                    <Select value={newTravel.travelType} onValueChange={(v) => setNewTravel({ ...newTravel, travelType: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="adventure">Adventure</SelectItem>
                        <SelectItem value="relaxation">Relaxation</SelectItem>
                        <SelectItem value="cultural">Cultural</SelectItem>
                        <SelectItem value="pilgrimage">Pilgrimage</SelectItem>
                        <SelectItem value="business">Business</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Priority (1 = highest)</Label>
                    <Select value={newTravel.priority} onValueChange={(v) => setNewTravel({ ...newTravel, priority: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((p) => (
                          <SelectItem key={p} value={p.toString()}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Budget (INR)</Label>
                    <Input
                      type="number"
                      placeholder="Estimated budget"
                      value={newTravel.estimated_budget}
                      onChange={(e) => setNewTravel({ ...newTravel, estimated_budget: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Best Time to Visit</Label>
                    <Input
                      placeholder="e.g., Oct-Mar"
                      value={newTravel.best_time}
                      onChange={(e) => setNewTravel({ ...newTravel, best_time: e.target.value })}
                    />
                  </div>
                </div>
                <Button className="w-full" onClick={handleAddTravel}>Add Destination</Button>
              </div>
            )}

            {activeTab === "experiences" && (
              <div className="space-y-4">
                <div>
                  <Label>Experience *</Label>
                  <Input
                    placeholder="e.g., Skydiving"
                    value={newExperience.title}
                    onChange={(e) => setNewExperience({ ...newExperience, title: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Category</Label>
                    <Select value={newExperience.category} onValueChange={(v) => setNewExperience({ ...newExperience, category: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="adventure">Adventure</SelectItem>
                        <SelectItem value="learning">Learning</SelectItem>
                        <SelectItem value="social">Social</SelectItem>
                        <SelectItem value="creative">Creative</SelectItem>
                        <SelectItem value="spiritual">Spiritual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Priority (1 = highest)</Label>
                    <Select value={newExperience.priority} onValueChange={(v) => setNewExperience({ ...newExperience, priority: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((p) => (
                          <SelectItem key={p} value={p.toString()}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Estimated Cost (INR)</Label>
                  <Input
                    type="number"
                    placeholder="Optional"
                    value={newExperience.estimated_cost}
                    onChange={(e) => setNewExperience({ ...newExperience, estimated_cost: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Notes</Label>
                  <Textarea
                    placeholder="Any details..."
                    value={newExperience.notes}
                    onChange={(e) => setNewExperience({ ...newExperience, notes: e.target.value })}
                  />
                </div>
                <Button className="w-full" onClick={handleAddExperience}>Add Experience</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="plans" className="gap-2">
            <Rocket className="h-4 w-4" />
            Plans
          </TabsTrigger>
          <TabsTrigger value="travel" className="gap-2">
            <Plane className="h-4 w-4" />
            Travel
          </TabsTrigger>
          <TabsTrigger value="experiences" className="gap-2">
            <Star className="h-4 w-4" />
            Experiences
          </TabsTrigger>
        </TabsList>

        {/* Plans Tab */}
        <TabsContent value="plans" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold">{planStats.total}</p><p className="text-sm text-muted-foreground">Total</p></CardContent></Card>
            <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20"><CardContent className="pt-4"><p className="text-2xl font-bold text-blue-500">{planStats.active}</p><p className="text-sm text-muted-foreground">Active</p></CardContent></Card>
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold text-green-500">{planStats.achieved}</p><p className="text-sm text-muted-foreground">Achieved</p></CardContent></Card>
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold text-yellow-500">{planStats.paused}</p><p className="text-sm text-muted-foreground">Paused</p></CardContent></Card>
          </div>

          {plans.length === 0 ? (
            <Card><CardContent className="py-12 text-center"><Rocket className="h-16 w-16 mx-auto text-muted-foreground mb-4" /><p className="text-muted-foreground">No plans yet. Dream big!</p></CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => (
                <Card key={plan.id} className="hover:border-indigo-500/50 transition-colors">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant="outline" className={statusColors[plan.status]}>{plan.status}</Badge>
                      <Badge variant="outline">{getTimeframeLabel(plan.timeframe)}</Badge>
                    </div>
                    <h3 className="font-bold text-lg">{plan.title}</h3>
                    <p className="text-sm text-muted-foreground capitalize mb-2">{plan.category}</p>
                    {plan.description && <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{plan.description}</p>}
                    <div className="flex gap-2">
                      <Select value={plan.status} onValueChange={(v) => handleStatusChange(plan.id, v, "plan")}>
                        <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="paused">Paused</SelectItem>
                          <SelectItem value="achieved">Achieved</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-red-500" onClick={() => handleDelete(plan.id, "plan")}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Travel Tab */}
        <TabsContent value="travel" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold">{travelStats.total}</p><p className="text-sm text-muted-foreground">Total</p></CardContent></Card>
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold text-gray-500">{travelStats.wishlist}</p><p className="text-sm text-muted-foreground">Wishlist</p></CardContent></Card>
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold text-purple-500">{travelStats.planned}</p><p className="text-sm text-muted-foreground">Planned</p></CardContent></Card>
            <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20"><CardContent className="pt-4"><p className="text-2xl font-bold text-green-500">{travelStats.visited}</p><p className="text-sm text-muted-foreground">Visited</p></CardContent></Card>
          </div>

          {travel.length === 0 ? (
            <Card><CardContent className="py-12 text-center"><Plane className="h-16 w-16 mx-auto text-muted-foreground mb-4" /><p className="text-muted-foreground">No destinations yet. Where will you go?</p></CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {travel.map((item) => (
                <Card key={item.id} className="hover:border-indigo-500/50 transition-colors">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant="outline" className={statusColors[item.status]}>{item.status}</Badge>
                      <span className="text-yellow-500">{getPriorityStars(item.priority)}</span>
                    </div>
                    <h3 className="font-bold text-lg flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-red-500" />
                      {item.destination}
                    </h3>
                    {item.country && <p className="text-sm text-muted-foreground">{item.country}</p>}
                    <div className="flex flex-wrap gap-2 mt-2 text-sm text-muted-foreground">
                      <Badge variant="outline">{item.type}</Badge>
                      {item.estimated_budget && (
                        <span className="flex items-center gap-1"><IndianRupee className="h-3 w-3" />{item.estimated_budget.toLocaleString()}</span>
                      )}
                      {item.best_time && <span>{item.best_time}</span>}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Select value={item.status} onValueChange={(v) => handleStatusChange(item.id, v, "travel")}>
                        <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="wishlist">Wishlist</SelectItem>
                          <SelectItem value="planned">Planned</SelectItem>
                          <SelectItem value="visited">Visited</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-red-500" onClick={() => handleDelete(item.id, "travel")}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Experiences Tab */}
        <TabsContent value="experiences" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold">{expStats.total}</p><p className="text-sm text-muted-foreground">Total</p></CardContent></Card>
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold text-gray-500">{expStats.wishlist}</p><p className="text-sm text-muted-foreground">Wishlist</p></CardContent></Card>
            <Card><CardContent className="pt-4"><p className="text-2xl font-bold text-purple-500">{expStats.planned}</p><p className="text-sm text-muted-foreground">Planned</p></CardContent></Card>
            <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20"><CardContent className="pt-4"><p className="text-2xl font-bold text-green-500">{expStats.completed}</p><p className="text-sm text-muted-foreground">Completed</p></CardContent></Card>
          </div>

          {experiences.length === 0 ? (
            <Card><CardContent className="py-12 text-center"><Star className="h-16 w-16 mx-auto text-muted-foreground mb-4" /><p className="text-muted-foreground">No experiences yet. What do you want to try?</p></CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {experiences.map((item) => (
                <Card key={item.id} className="hover:border-indigo-500/50 transition-colors">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant="outline" className={statusColors[item.status]}>{item.status}</Badge>
                      <span className="text-yellow-500">{getPriorityStars(item.priority)}</span>
                    </div>
                    <h3 className="font-bold text-lg">{item.title}</h3>
                    <div className="flex flex-wrap gap-2 mt-2 text-sm text-muted-foreground">
                      <Badge variant="outline">{item.category}</Badge>
                      {item.estimated_cost && (
                        <span className="flex items-center gap-1"><IndianRupee className="h-3 w-3" />{item.estimated_cost.toLocaleString()}</span>
                      )}
                    </div>
                    {item.notes && <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{item.notes}</p>}
                    <div className="flex gap-2 mt-3">
                      <Select value={item.status} onValueChange={(v) => handleStatusChange(item.id, v, "experience")}>
                        <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="wishlist">Wishlist</SelectItem>
                          <SelectItem value="planned">Planned</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-red-500" onClick={() => handleDelete(item.id, "experience")}><Trash2 className="h-4 w-4" /></Button>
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
