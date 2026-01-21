import { NextResponse } from "next/server";
import db, { addXP } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type"); // accounts, transactions, categories, summary
    const period = searchParams.get("period"); // today, week, month, year
    const accountId = searchParams.get("account_id");
    const categoryId = searchParams.get("category_id");

    if (type === "accounts") {
      const accounts = db.prepare(`
        SELECT a.*,
          (SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0)
           FROM transactions WHERE account_id = a.id) as calculated_balance
        FROM accounts a
        WHERE is_active = 1
        ORDER BY name
      `).all();
      return NextResponse.json({ accounts });
    }

    if (type === "categories") {
      const categories = db.prepare("SELECT * FROM finance_categories ORDER BY type, name").all();
      return NextResponse.json({ categories });
    }

    if (type === "transactions") {
      let query = `
        SELECT t.*, a.name as account_name, c.name as category_name, c.icon as category_icon
        FROM transactions t
        LEFT JOIN accounts a ON t.account_id = a.id
        LEFT JOIN finance_categories c ON t.category_id = c.id
        WHERE 1=1
      `;
      const params: unknown[] = [];

      if (accountId) {
        query += " AND t.account_id = ?";
        params.push(accountId);
      }
      if (categoryId) {
        query += " AND t.category_id = ?";
        params.push(categoryId);
      }

      if (period === "today") {
        query += " AND DATE(t.transaction_date) = DATE('now')";
      } else if (period === "week") {
        query += " AND t.transaction_date >= DATE('now', '-7 days')";
      } else if (period === "month") {
        query += " AND t.transaction_date >= DATE('now', 'start of month')";
      } else if (period === "year") {
        query += " AND t.transaction_date >= DATE('now', 'start of year')";
      }

      query += " ORDER BY t.transaction_date DESC LIMIT 100";

      const transactions = db.prepare(query).all(...params);
      return NextResponse.json({ transactions });
    }

    // Default: Get summary
    const accounts = db.prepare(`
      SELECT * FROM accounts WHERE is_active = 1
    `).all();

    const monthStats = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
      FROM transactions
      WHERE transaction_date >= DATE('now', 'start of month')
    `).get() as { income: number; expense: number };

    const todayStats = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
      FROM transactions
      WHERE DATE(transaction_date) = DATE('now')
    `).get() as { income: number; expense: number };

    const recentTransactions = db.prepare(`
      SELECT t.*, a.name as account_name, c.name as category_name
      FROM transactions t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN finance_categories c ON t.category_id = c.id
      ORDER BY t.transaction_date DESC
      LIMIT 10
    `).all();

    const categorySpending = db.prepare(`
      SELECT c.name, c.icon, c.color, COALESCE(SUM(t.amount), 0) as total
      FROM finance_categories c
      LEFT JOIN transactions t ON c.id = t.category_id
        AND t.type = 'expense'
        AND t.transaction_date >= DATE('now', 'start of month')
      WHERE c.type = 'expense'
      GROUP BY c.id
      ORDER BY total DESC
      LIMIT 5
    `).all();

    const totalBalance = (accounts as { balance: number }[]).reduce((sum, acc) => sum + acc.balance, 0);

    return NextResponse.json({
      accounts,
      totalBalance,
      monthStats,
      todayStats,
      recentTransactions,
      categorySpending,
    });
  } catch (error) {
    console.error("Error fetching finance data:", error);
    return NextResponse.json({ error: "Failed to fetch finance data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { action } = data;

    if (action === "create_account") {
      const { name, type, balance, currency } = data;
      if (!name) {
        return NextResponse.json({ error: "Account name is required" }, { status: 400 });
      }

      const result = db.prepare(`
        INSERT INTO accounts (name, type, balance, currency)
        VALUES (?, ?, ?, ?)
      `).run(name, type || "bank", balance || 0, currency || "INR");

      const account = db.prepare("SELECT * FROM accounts WHERE id = ?").get(result.lastInsertRowid);
      return NextResponse.json({ account });
    }

    if (action === "create_transaction") {
      const { account_id, category_id, amount, type, description, payee, transaction_date } = data;

      if (!account_id || !amount || !type) {
        return NextResponse.json({ error: "Account, amount, and type are required" }, { status: 400 });
      }

      const result = db.prepare(`
        INSERT INTO transactions (account_id, category_id, amount, type, description, payee, transaction_date)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        account_id,
        category_id || null,
        amount,
        type,
        description || null,
        payee || null,
        transaction_date || new Date().toISOString()
      );

      // Update account balance
      const balanceChange = type === "income" ? amount : -amount;
      db.prepare("UPDATE accounts SET balance = balance + ? WHERE id = ?").run(balanceChange, account_id);

      // Award XP for logging transaction
      addXP(5);

      const transaction = db.prepare(`
        SELECT t.*, a.name as account_name, c.name as category_name
        FROM transactions t
        LEFT JOIN accounts a ON t.account_id = a.id
        LEFT JOIN finance_categories c ON t.category_id = c.id
        WHERE t.id = ?
      `).get(result.lastInsertRowid);

      return NextResponse.json({ transaction, xpEarned: 5 });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error in finance POST:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    if (type === "account") {
      db.prepare("UPDATE accounts SET is_active = 0 WHERE id = ?").run(id);
    } else if (type === "transaction") {
      // Get transaction to reverse balance
      const transaction = db.prepare("SELECT * FROM transactions WHERE id = ?").get(id) as {
        account_id: number;
        amount: number;
        type: string;
      } | undefined;

      if (transaction) {
        const balanceChange = transaction.type === "income" ? -transaction.amount : transaction.amount;
        db.prepare("UPDATE accounts SET balance = balance + ? WHERE id = ?").run(balanceChange, transaction.account_id);
        db.prepare("DELETE FROM transactions WHERE id = ?").run(id);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting:", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
