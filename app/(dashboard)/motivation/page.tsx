"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Quote,
  RefreshCw,
  Heart,
  Flame,
  Shuffle,
  Play,
  Sparkles,
  Target,
  Brain,
  Dumbbell,
  Zap,
  SkipForward,
  Eye,
  Trash2,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface QuoteData {
  id: number;
  quote: string;
  author: string;
  category: string;
  is_favorite: number;
}

interface VideoData {
  video_id: string;
  title: string;
  thumbnail: string;
  channel: string;
}

const categories = [
  { id: "motivation", label: "Motivation", icon: Flame, color: "orange" },
  { id: "discipline", label: "Discipline", icon: Brain, color: "blue" },
  { id: "fitness", label: "Fitness", icon: Dumbbell, color: "red" },
  { id: "success", label: "Success", icon: Target, color: "green" },
  { id: "hindi", label: "Hindi", icon: Sparkles, color: "purple" },
];

const categoryColors: Record<string, string> = {
  motivation: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  discipline: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  fitness: "bg-red-500/10 text-red-500 border-red-500/20",
  success: "bg-green-500/10 text-green-500 border-green-500/20",
  hindi: "bg-purple-500/10 text-purple-500 border-purple-500/20",
};

export default function MotivationPage() {
  const [currentQuote, setCurrentQuote] = useState<QuoteData | null>(null);
  const [allQuotes, setAllQuotes] = useState<QuoteData[]>([]);
  const [videos, setVideos] = useState<VideoData[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("motivation");
  const [watchedCount, setWatchedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchData = useCallback(async (category: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/motivation?category=${category}`);
      const data = await res.json();
      setAllQuotes(data.quotes || []);
      setVideos(data.videos || []);
      setWatchedCount(data.watchedCount || 0);
      setCurrentVideoIndex(0);
      if (data.quotes?.length > 0) {
        setCurrentQuote(data.quotes[Math.floor(Math.random() * data.quotes.length)]);
      }
    } catch (error) {
      console.error("Error fetching motivation data:", error);
      toast.error("Failed to load videos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(selectedCategory);
  }, [selectedCategory, fetchData]);

  const fetchMoreVideos = async () => {
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/motivation?action=videos&category=${selectedCategory}`);
      const data = await res.json();
      if (data.videos?.length > 0) {
        setVideos(data.videos);
        setCurrentVideoIndex(0);
        setWatchedCount(data.watchedCount || 0);
        toast.success("Fresh videos loaded!");
      } else {
        toast.error("No more new videos");
      }
    } catch (error) {
      toast.error("Failed to load more videos");
    } finally {
      setLoadingMore(false);
    }
  };

  const markWatched = async (video: VideoData) => {
    try {
      await fetch("/api/motivation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "watched",
          videoId: video.video_id,
          title: video.title,
          category: selectedCategory,
        }),
      });
      setWatchedCount(prev => prev + 1);
    } catch (error) {
      console.error("Error marking video as watched:", error);
    }
  };

  const nextVideo = async () => {
    const currentVideo = videos[currentVideoIndex];
    if (currentVideo) {
      await markWatched(currentVideo);
    }

    if (currentVideoIndex + 1 >= videos.length) {
      // Fetch more videos when we run out
      await fetchMoreVideos();
    } else {
      setCurrentVideoIndex(prev => prev + 1);
    }
  };

  const clearWatchedHistory = async () => {
    try {
      await fetch("/api/motivation?action=clear_watched", { method: "DELETE" });
      setWatchedCount(0);
      toast.success("Watched history cleared!");
      fetchData(selectedCategory);
    } catch (error) {
      toast.error("Failed to clear history");
    }
  };

  const getRandomQuote = () => {
    if (allQuotes.length > 0) {
      const randomIndex = Math.floor(Math.random() * allQuotes.length);
      setCurrentQuote(allQuotes[randomIndex]);
    }
  };

  const toggleFavorite = async (quote: QuoteData) => {
    try {
      await fetch("/api/motivation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: quote.id, is_favorite: quote.is_favorite ? 0 : 1 }),
      });
      setAllQuotes(prev =>
        prev.map(q => (q.id === quote.id ? { ...q, is_favorite: q.is_favorite ? 0 : 1 } : q))
      );
      if (currentQuote?.id === quote.id) {
        setCurrentQuote({ ...currentQuote, is_favorite: currentQuote.is_favorite ? 0 : 1 });
      }
      toast.success(quote.is_favorite ? "Removed from favorites" : "Added to favorites");
    } catch (error) {
      toast.error("Failed to update favorite");
    }
  };

  const currentVideo = videos[currentVideoIndex];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-muted-foreground">Loading motivational videos...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl flex items-center gap-2">
            <Flame className="h-7 w-7 text-orange-500" />
            Motivation
          </h1>
          <p className="text-muted-foreground">Unlimited motivational videos from YouTube</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Eye className="h-3 w-3" />
            {watchedCount} watched
          </Badge>
          <Button variant="ghost" size="icon" onClick={clearWatchedHistory} title="Clear watch history">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
              className="gap-1"
            >
              <Icon className="h-4 w-4" />
              {cat.label}
            </Button>
          );
        })}
      </div>

      {/* Video Player */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {currentVideo ? (
            <div className="relative">
              {/* Video Embed */}
              <div className="aspect-video w-full bg-black">
                <iframe
                  key={currentVideo.video_id}
                  src={`https://www.youtube.com/embed/${currentVideo.video_id}?rel=0&modestbranding=1&autoplay=1`}
                  title={currentVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              {/* Video Info & Controls */}
              <div className="p-4">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg line-clamp-2">{currentVideo.title}</h3>
                    <p className="text-sm text-muted-foreground">{currentVideo.channel}</p>
                  </div>
                  <Badge variant="outline" className={categoryColors[selectedCategory]}>
                    {selectedCategory}
                  </Badge>
                </div>

                {/* Main Controls */}
                <div className="flex items-center justify-center gap-3">
                  <Button
                    size="lg"
                    className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 gap-2 px-8"
                    onClick={nextVideo}
                    disabled={loadingMore}
                  >
                    {loadingMore ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <SkipForward className="h-5 w-5" />
                    )}
                    Next Video
                  </Button>
                  <Button variant="outline" onClick={fetchMoreVideos} disabled={loadingMore}>
                    <Shuffle className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>

                <p className="text-center text-xs text-muted-foreground mt-3">
                  Video {currentVideoIndex + 1} of {videos.length} • Click Next to mark as watched and load new
                </p>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <RefreshCw className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No videos available</p>
              <Button onClick={fetchMoreVideos} className="mt-4">
                Load Videos
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Video Queue */}
      {videos.length > 1 && (
        <div>
          <h3 className="font-medium mb-3">Up Next</h3>
          <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
            {videos.slice(currentVideoIndex + 1, currentVideoIndex + 6).map((video, idx) => (
              <Card
                key={video.video_id}
                className="cursor-pointer transition-all hover:border-orange-500/50"
                onClick={() => setCurrentVideoIndex(currentVideoIndex + idx + 1)}
              >
                <CardContent className="p-2">
                  <div className="relative aspect-video rounded overflow-hidden mb-2">
                    <img
                      src={video.thumbnail || `https://img.youtube.com/vi/${video.video_id}/mqdefault.jpg`}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <Play className="h-8 w-8 text-white" />
                    </div>
                  </div>
                  <p className="text-xs font-medium line-clamp-2">{video.title}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Quote Section */}
      <Card className="bg-gradient-to-br from-violet-500/10 via-purple-500/10 to-pink-500/10 border-violet-500/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <Quote className="h-8 w-8 text-violet-500 shrink-0 mt-1" />
            <div className="flex-1">
              {currentQuote && (
                <>
                  <blockquote className="text-lg md:text-xl font-medium leading-relaxed">
                    &ldquo;{currentQuote.quote}&rdquo;
                  </blockquote>
                  <div className="flex items-center justify-between mt-4">
                    <p className="text-muted-foreground">— {currentQuote.author}</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleFavorite(currentQuote)}
                    >
                      <Heart className={`h-5 w-5 ${currentQuote.is_favorite ? "fill-red-500 text-red-500" : ""}`} />
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex justify-center mt-4">
            <Button onClick={getRandomQuote} variant="outline" size="sm" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              New Quote
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Emergency Motivation */}
      <Card className="bg-gradient-to-r from-red-500/10 to-orange-500/10 border-red-500/20">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Zap className="h-6 w-6 text-orange-500" />
              <div>
                <p className="font-medium">Need Emergency Motivation?</p>
                <p className="text-sm text-muted-foreground">Fresh video + random quote!</p>
              </div>
            </div>
            <Button
              className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600"
              onClick={() => {
                fetchMoreVideos();
                getRandomQuote();
              }}
              disabled={loadingMore}
            >
              <Flame className="h-4 w-4 mr-2" />
              Motivate Me!
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
