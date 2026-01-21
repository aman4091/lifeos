"use client";

import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MessageSquare,
  Send,
  RefreshCw,
  Sparkles,
  Trash2,
  Utensils,
  Dumbbell,
  FileText,
  Bot,
  User,
} from "lucide-react";
import { toast } from "sonner";

interface ChatMessage {
  id?: number;
  role: string;
  content: string;
  created_at?: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const fetchHistory = async () => {
    try {
      const res = await fetch("/api/chat?action=history");
      const data = await res.json();
      setMessages(data.history || []);
    } catch (error) {
      console.error("Error fetching chat history:", error);
    } finally {
      setInitialLoading(false);
    }
  };

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "chat", message: userMessage }),
      });

      const data = await res.json();
      if (data.response) {
        setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
      } else {
        toast.error("Failed to get response");
      }
    } catch (error) {
      toast.error("Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const quickAction = async (action: string) => {
    setLoading(true);
    try {
      if (action === "motivation") {
        setMessages((prev) => [...prev, { role: "user", content: "Give me some motivation!" }]);
        const res = await fetch("/api/chat?action=daily_motivation");
        const data = await res.json();
        setMessages((prev) => [...prev, { role: "assistant", content: data.motivation || "Stay focused!" }]);
      } else if (action === "meals") {
        setMessages((prev) => [...prev, { role: "user", content: "Suggest some healthy meals" }]);
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "meal_suggestions", preferences: {} }),
        });
        const data = await res.json();
        setMessages((prev) => [...prev, { role: "assistant", content: data.suggestions || "Here are some meal ideas..." }]);
      } else if (action === "workout") {
        setMessages((prev) => [...prev, { role: "user", content: "Generate a workout plan" }]);
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "workout_plan", preferences: { duration: 30 } }),
        });
        const data = await res.json();
        setMessages((prev) => [...prev, { role: "assistant", content: data.plan || "Here's your workout..." }]);
      } else if (action === "report") {
        setMessages((prev) => [...prev, { role: "user", content: "Show me my weekly report" }]);
        const res = await fetch("/api/chat?action=weekly_report");
        const data = await res.json();
        setMessages((prev) => [...prev, { role: "assistant", content: data.report || "Here's your weekly progress..." }]);
      }
    } catch (error) {
      toast.error("Failed to process request");
    } finally {
      setLoading(false);
    }
  };

  const clearChat = async () => {
    try {
      await fetch("/api/chat", { method: "DELETE" });
      setMessages([]);
      toast.success("Chat cleared");
    } catch (error) {
      toast.error("Failed to clear chat");
    }
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl flex items-center gap-2">
            <MessageSquare className="h-7 w-7 text-violet-500" />
            AI Coach
          </h1>
          <p className="text-muted-foreground text-sm">Personal coach • Remembers your preferences</p>
        </div>
        <Button variant="outline" size="icon" onClick={clearChat}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2 mb-4 shrink-0">
        <Button variant="outline" size="sm" onClick={() => quickAction("motivation")} disabled={loading}>
          <Sparkles className="h-4 w-4 mr-2 text-yellow-500" />
          Motivate
        </Button>
        <Button variant="outline" size="sm" onClick={() => quickAction("meals")} disabled={loading}>
          <Utensils className="h-4 w-4 mr-2 text-green-500" />
          Meals
        </Button>
        <Button variant="outline" size="sm" onClick={() => quickAction("workout")} disabled={loading}>
          <Dumbbell className="h-4 w-4 mr-2 text-red-500" />
          Workout
        </Button>
        <Button variant="outline" size="sm" onClick={() => quickAction("report")} disabled={loading}>
          <FileText className="h-4 w-4 mr-2 text-blue-500" />
          Report
        </Button>
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Messages Container - Scrollable */}
        <div
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto p-4"
          style={{ scrollBehavior: "smooth" }}
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Bot className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">Start a Conversation</h3>
              <p className="text-muted-foreground max-w-md mt-2 text-sm">
                Main tumhara personal AI coach hun. Mujhe kuch bhi batao - diet, fitness, goals, habits.
                Jo bhi yaad rakhna ho, bol do - main save kar lunga!
              </p>
              <p className="text-xs text-muted-foreground mt-4">
                Example: &quot;yaad rakh Tuesday ko salt nahi khata&quot;
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/10">
                      <Bot className="h-4 w-4 text-violet-500" />
                    </div>
                  )}
                  <div
                    className={`rounded-lg px-4 py-3 max-w-[85%] ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                  </div>
                  {msg.role === "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary">
                      <User className="h-4 w-4 text-primary-foreground" />
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/10">
                    <Bot className="h-4 w-4 text-violet-500" />
                  </div>
                  <div className="bg-muted rounded-lg px-4 py-3">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span className="text-sm text-muted-foreground">Typing...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area - Fixed at bottom */}
        <div className="p-4 border-t shrink-0 bg-background">
          <div className="flex gap-2">
            <Input
              placeholder="Kuch bhi pucho..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
              className="flex-1"
            />
            <Button onClick={sendMessage} disabled={loading || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
