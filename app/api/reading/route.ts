import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status"); // to_read, reading, completed, dropped

    let query = "SELECT * FROM books WHERE 1=1";
    const params: unknown[] = [];

    if (status) {
      query += " AND status = ?";
      params.push(status);
    }

    query += " ORDER BY CASE WHEN status = 'reading' THEN 0 ELSE 1 END, created_at DESC";

    const books = db.prepare(query).all(...params);

    // Get current reading
    const currentlyReading = db.prepare(`
      SELECT * FROM books WHERE status = 'reading' ORDER BY updated_at DESC LIMIT 1
    `).get();

    // Get reading stats
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_books,
        COUNT(CASE WHEN status = 'reading' THEN 1 END) as reading,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'to_read' THEN 1 END) as to_read,
        COALESCE(SUM(current_page), 0) as total_pages_read
      FROM books
    `).get();

    // Get today's reading log
    const todayLog = db.prepare(`
      SELECT COALESCE(SUM(pages_read), 0) as pages, COALESCE(SUM(minutes_read), 0) as minutes
      FROM reading_log
      WHERE DATE(logged_at) = DATE('now')
    `).get();

    return NextResponse.json({ books, currentlyReading, stats, todayLog });
  } catch (error) {
    console.error("Error fetching books:", error);
    return NextResponse.json({ error: "Failed to fetch books" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { action } = data;

    if (action === "add_book") {
      const { title, author, total_pages, total_chapters, category } = data;

      if (!title) {
        return NextResponse.json({ error: "Title is required" }, { status: 400 });
      }

      const result = db.prepare(`
        INSERT INTO books (title, author, total_pages, total_chapters, category, status)
        VALUES (?, ?, ?, ?, ?, 'to_read')
      `).run(title, author || null, total_pages || null, total_chapters || null, category || null);

      addXP(5);

      const book = db.prepare("SELECT * FROM books WHERE id = ?").get(result.lastInsertRowid);
      return NextResponse.json({ book, xpEarned: 5 });
    }

    if (action === "log_reading") {
      const { book_id, pages_read, chapters_read, minutes_read, notes } = data;

      if (!book_id) {
        return NextResponse.json({ error: "Book ID is required" }, { status: 400 });
      }

      // Log reading session
      db.prepare(`
        INSERT INTO reading_log (book_id, pages_read, chapters_read, minutes_read, notes)
        VALUES (?, ?, ?, ?, ?)
      `).run(book_id, pages_read || 0, chapters_read || 0, minutes_read || 0, notes || null);

      // Update book progress
      if (pages_read) {
        db.prepare("UPDATE books SET current_page = current_page + ? WHERE id = ?").run(pages_read, book_id);
      }
      if (chapters_read) {
        db.prepare("UPDATE books SET current_chapter = current_chapter + ? WHERE id = ?").run(chapters_read, book_id);
      }

      // Check if book is completed
      const book = db.prepare("SELECT * FROM books WHERE id = ?").get(book_id) as {
        current_page: number;
        total_pages: number | null;
        status: string;
      } | undefined;

      let xpEarned = 10;
      if (book && book.total_pages && book.current_page >= book.total_pages && book.status !== "completed") {
        db.prepare("UPDATE books SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?").run(book_id);
        xpEarned += 50; // Bonus for completing book
      }

      addXP(xpEarned);

      return NextResponse.json({ success: true, xpEarned });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in reading POST:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const data = await request.json();
    const { id, status, rating, notes, current_page, current_chapter } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const updates: string[] = [];
    const params: unknown[] = [];

    if (status !== undefined) {
      updates.push("status = ?");
      params.push(status);
      if (status === "reading") {
        updates.push("started_at = COALESCE(started_at, CURRENT_TIMESTAMP)");
      } else if (status === "completed") {
        updates.push("completed_at = CURRENT_TIMESTAMP");
      }
    }
    if (rating !== undefined) {
      updates.push("rating = ?");
      params.push(rating);
    }
    if (notes !== undefined) {
      updates.push("notes = ?");
      params.push(notes);
    }
    if (current_page !== undefined) {
      updates.push("current_page = ?");
      params.push(current_page);
    }
    if (current_chapter !== undefined) {
      updates.push("current_chapter = ?");
      params.push(current_chapter);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 });
    }

    params.push(id);
    db.prepare(`UPDATE books SET ${updates.join(", ")} WHERE id = ?`).run(...params);

    const book = db.prepare("SELECT * FROM books WHERE id = ?").get(id);
    return NextResponse.json({ book });
  } catch (error) {
    console.error("Error updating book:", error);
    return NextResponse.json({ error: "Failed to update book" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    db.prepare("DELETE FROM reading_log WHERE book_id = ?").run(id);
    db.prepare("DELETE FROM books WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting book:", error);
    return NextResponse.json({ error: "Failed to delete book" }, { status: 500 });
  }
}
