"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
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
  BookOpen,
  Plus,
  RefreshCw,
  BookMarked,
  CheckCircle2,
  Clock,
  FileText,
  Star,
  Trash2,
  Play,
} from "lucide-react";
import { toast } from "sonner";

interface Book {
  id: number;
  title: string;
  author: string | null;
  total_pages: number | null;
  total_chapters: number | null;
  current_page: number;
  current_chapter: number;
  category: string | null;
  status: string;
  rating: number | null;
  notes: string | null;
  started_at: string | null;
  completed_at: string | null;
}

interface Stats {
  total_books: number;
  reading: number;
  completed: number;
  to_read: number;
  total_pages_read: number;
}

const statusColors: Record<string, string> = {
  to_read: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  reading: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  completed: "bg-green-500/10 text-green-500 border-green-500/20",
  dropped: "bg-red-500/10 text-red-500 border-red-500/20",
};

export default function ReadingPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [currentlyReading, setCurrentlyReading] = useState<Book | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [todayLog, setTodayLog] = useState({ pages: 0, minutes: 0 });
  const [loading, setLoading] = useState(true);
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [logReadingOpen, setLogReadingOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  // Form states
  const [newBook, setNewBook] = useState({
    title: "",
    author: "",
    total_pages: "",
    total_chapters: "",
    category: "",
  });
  const [readingLog, setReadingLog] = useState({
    pages_read: "",
    chapters_read: "",
    minutes_read: "",
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/reading");
      const data = await res.json();
      setBooks(data.books || []);
      setCurrentlyReading(data.currentlyReading || null);
      setStats(data.stats || null);
      setTodayLog(data.todayLog || { pages: 0, minutes: 0 });
    } catch (error) {
      console.error("Error fetching reading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddBook = async () => {
    if (!newBook.title) {
      toast.error("Book title is required");
      return;
    }

    try {
      const res = await fetch("/api/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_book",
          ...newBook,
          total_pages: newBook.total_pages ? parseInt(newBook.total_pages) : null,
          total_chapters: newBook.total_chapters ? parseInt(newBook.total_chapters) : null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Book added! +${data.xpEarned} XP`);
        setAddBookOpen(false);
        setNewBook({ title: "", author: "", total_pages: "", total_chapters: "", category: "" });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to add book");
    }
  };

  const handleLogReading = async () => {
    if (!selectedBook) return;

    try {
      const res = await fetch("/api/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_reading",
          book_id: selectedBook.id,
          pages_read: readingLog.pages_read ? parseInt(readingLog.pages_read) : 0,
          chapters_read: readingLog.chapters_read ? parseInt(readingLog.chapters_read) : 0,
          minutes_read: readingLog.minutes_read ? parseInt(readingLog.minutes_read) : 0,
          notes: readingLog.notes || null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Reading logged! +${data.xpEarned} XP`);
        setLogReadingOpen(false);
        setReadingLog({ pages_read: "", chapters_read: "", minutes_read: "", notes: "" });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to log reading");
    }
  };

  const handleStatusChange = async (book: Book, newStatus: string) => {
    try {
      const res = await fetch("/api/reading", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: book.id, status: newStatus }),
      });

      if (res.ok) {
        toast.success(`Status updated to ${newStatus}`);
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/reading?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Book deleted");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to delete book");
    }
  };

  const getProgress = (book: Book) => {
    if (!book.total_pages) return 0;
    return Math.min(100, Math.round((book.current_page / book.total_pages) * 100));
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
            <BookOpen className="h-7 w-7 text-orange-500" />
            Reading
          </h1>
          <p className="text-muted-foreground">Track your reading journey</p>
        </div>
        <Dialog open={addBookOpen} onOpenChange={setAddBookOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Book
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Book</DialogTitle>
              <DialogDescription>Add a book to your reading list</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Title *</Label>
                <Input
                  placeholder="Book title"
                  value={newBook.title}
                  onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                />
              </div>
              <div>
                <Label>Author</Label>
                <Input
                  placeholder="Author name"
                  value={newBook.author}
                  onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Total Pages</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newBook.total_pages}
                    onChange={(e) => setNewBook({ ...newBook, total_pages: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Total Chapters</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newBook.total_chapters}
                    onChange={(e) => setNewBook({ ...newBook, total_chapters: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Category</Label>
                <Select value={newBook.category} onValueChange={(v) => setNewBook({ ...newBook, category: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fiction">Fiction</SelectItem>
                    <SelectItem value="non-fiction">Non-Fiction</SelectItem>
                    <SelectItem value="self-help">Self-Help</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="biography">Biography</SelectItem>
                    <SelectItem value="science">Science</SelectItem>
                    <SelectItem value="philosophy">Philosophy</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleAddBook}>Add Book</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Currently Reading</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.reading || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Books Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{stats?.completed || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">To Read</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.to_read || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today&apos;s Reading</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayLog.pages} pages</div>
            <p className="text-sm text-muted-foreground">{todayLog.minutes} min</p>
          </CardContent>
        </Card>
      </div>

      {/* Currently Reading */}
      {currentlyReading && (
        <Card className="bg-gradient-to-br from-orange-500/10 to-yellow-500/10 border-orange-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookMarked className="h-5 w-5 text-orange-500" />
              Currently Reading
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold">{currentlyReading.title}</h3>
                {currentlyReading.author && (
                  <p className="text-muted-foreground">by {currentlyReading.author}</p>
                )}
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-sm">
                    Page {currentlyReading.current_page}
                    {currentlyReading.total_pages && ` of ${currentlyReading.total_pages}`}
                  </span>
                  {currentlyReading.total_pages && (
                    <span className="text-sm text-muted-foreground">
                      ({getProgress(currentlyReading)}% complete)
                    </span>
                  )}
                </div>
                {currentlyReading.total_pages && (
                  <Progress value={getProgress(currentlyReading)} className="mt-2 h-2" />
                )}
              </div>
              <Button
                onClick={() => {
                  setSelectedBook(currentlyReading);
                  setLogReadingOpen(true);
                }}
              >
                <Play className="h-4 w-4 mr-2" />
                Log Reading
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Log Reading Dialog */}
      <Dialog open={logReadingOpen} onOpenChange={setLogReadingOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Reading Session</DialogTitle>
            <DialogDescription>
              {selectedBook?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Pages Read</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={readingLog.pages_read}
                  onChange={(e) => setReadingLog({ ...readingLog, pages_read: e.target.value })}
                />
              </div>
              <div>
                <Label>Minutes Read</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={readingLog.minutes_read}
                  onChange={(e) => setReadingLog({ ...readingLog, minutes_read: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                placeholder="Any notes from this reading session..."
                value={readingLog.notes}
                onChange={(e) => setReadingLog({ ...readingLog, notes: e.target.value })}
              />
            </div>
            <Button className="w-full" onClick={handleLogReading}>Log Reading</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Book Tabs */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Books</TabsTrigger>
          <TabsTrigger value="reading">Reading</TabsTrigger>
          <TabsTrigger value="to_read">To Read</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>

        {["all", "reading", "to_read", "completed"].map((tab) => (
          <TabsContent key={tab} value={tab} className="space-y-4">
            {books.filter((b) => tab === "all" || b.status === tab).length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No books in this category</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {books
                  .filter((b) => tab === "all" || b.status === tab)
                  .map((book) => (
                    <Card key={book.id} className="hover:border-orange-500/50 transition-colors">
                      <CardContent className="pt-4">
                        <div className="flex justify-between items-start mb-2">
                          <Badge variant="outline" className={statusColors[book.status]}>
                            {book.status.replace("_", " ")}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-red-500"
                            onClick={() => handleDelete(book.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <h3 className="font-bold">{book.title}</h3>
                        {book.author && (
                          <p className="text-sm text-muted-foreground">by {book.author}</p>
                        )}
                        {book.total_pages && (
                          <div className="mt-3">
                            <div className="flex justify-between text-sm mb-1">
                              <span>Progress</span>
                              <span>{book.current_page}/{book.total_pages} pages</span>
                            </div>
                            <Progress value={getProgress(book)} className="h-2" />
                          </div>
                        )}
                        <div className="flex gap-2 mt-4">
                          {book.status !== "reading" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => handleStatusChange(book, "reading")}
                            >
                              <Play className="h-4 w-4 mr-1" />
                              Start
                            </Button>
                          )}
                          {book.status === "reading" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={() => {
                                  setSelectedBook(book);
                                  setLogReadingOpen(true);
                                }}
                              >
                                Log
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleStatusChange(book, "completed")}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
