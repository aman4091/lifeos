import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'life-os.db');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Initialize database with all tables
export function initializeDatabase() {
  db.exec(`
    -- User Profile & Settings
    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY DEFAULT 1,
      name TEXT,
      age INTEGER,
      gender TEXT,
      height_cm REAL,
      current_weight REAL,
      target_weight REAL,
      activity_level TEXT,
      diet_type TEXT,
      wake_time TEXT,
      sleep_time TEXT,
      timezone TEXT DEFAULT 'Asia/Kolkata',
      primary_goal TEXT,
      motivation TEXT,
      onboarding_completed INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Weight Log
    CREATE TABLE IF NOT EXISTS weight_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      weight REAL NOT NULL,
      body_fat_percent REAL,
      notes TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Body Measurements
    CREATE TABLE IF NOT EXISTS measurements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chest REAL,
      waist REAL,
      hips REAL,
      arms REAL,
      thighs REAL,
      neck REAL,
      measured_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Progress Photos
    CREATE TABLE IF NOT EXISTS progress_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      photo_path TEXT NOT NULL,
      photo_type TEXT,
      notes TEXT,
      taken_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Goals
    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      goal_type TEXT,
      target_value REAL,
      current_value REAL DEFAULT 0,
      unit TEXT,
      start_date DATE,
      end_date DATE,
      status TEXT DEFAULT 'active',
      parent_goal_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parent_goal_id) REFERENCES goals(id)
    );

    -- Goal Progress
    CREATE TABLE IF NOT EXISTS goal_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_id INTEGER NOT NULL,
      value REAL,
      notes TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (goal_id) REFERENCES goals(id)
    );

    -- Todos
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT DEFAULT 'medium',
      category TEXT,
      due_date DATETIME,
      due_time TEXT,
      estimated_minutes INTEGER,
      actual_minutes INTEGER,
      status TEXT DEFAULT 'pending',
      parent_id INTEGER,
      recurring TEXT,
      tags TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (parent_id) REFERENCES todos(id)
    );

    -- Habits
    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT,
      frequency TEXT DEFAULT 'daily',
      specific_days TEXT,
      target_count INTEGER DEFAULT 1,
      time_of_day TEXT,
      cue TEXT,
      routine TEXT,
      reward TEXT,
      difficulty INTEGER DEFAULT 3,
      importance INTEGER DEFAULT 3,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Habit Log
    CREATE TABLE IF NOT EXISTS habit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL,
      completed INTEGER DEFAULT 0,
      count INTEGER DEFAULT 0,
      notes TEXT,
      logged_date DATE NOT NULL,
      FOREIGN KEY (habit_id) REFERENCES habits(id),
      UNIQUE(habit_id, logged_date)
    );

    -- Habit Streaks
    CREATE TABLE IF NOT EXISTS habit_streaks (
      habit_id INTEGER PRIMARY KEY,
      current_streak INTEGER DEFAULT 0,
      best_streak INTEGER DEFAULT 0,
      last_completed DATE,
      FOREIGN KEY (habit_id) REFERENCES habits(id)
    );

    -- Finance: Accounts
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT,
      balance REAL DEFAULT 0,
      currency TEXT DEFAULT 'INR',
      icon TEXT,
      color TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Finance: Categories
    CREATE TABLE IF NOT EXISTS finance_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT,
      parent_id INTEGER,
      icon TEXT,
      color TEXT,
      budget_monthly REAL,
      FOREIGN KEY (parent_id) REFERENCES finance_categories(id)
    );

    -- Finance: Transactions
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      category_id INTEGER,
      amount REAL NOT NULL,
      type TEXT NOT NULL,
      description TEXT,
      payee TEXT,
      receipt_photo TEXT,
      transfer_to_account INTEGER,
      is_recurring INTEGER DEFAULT 0,
      recurring_frequency TEXT,
      tags TEXT,
      transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES accounts(id),
      FOREIGN KEY (category_id) REFERENCES finance_categories(id),
      FOREIGN KEY (transfer_to_account) REFERENCES accounts(id)
    );

    -- Finance: Budgets
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER,
      amount REAL NOT NULL,
      period TEXT DEFAULT 'monthly',
      start_date DATE,
      end_date DATE,
      FOREIGN KEY (category_id) REFERENCES finance_categories(id)
    );

    -- Finance: Investments
    CREATE TABLE IF NOT EXISTS investments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT,
      invested_amount REAL,
      current_value REAL,
      units REAL,
      purchase_date DATE,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Finance: Debts
    CREATE TABLE IF NOT EXISTS debts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT,
      principal REAL,
      interest_rate REAL,
      emi REAL,
      start_date DATE,
      end_date DATE,
      remaining_amount REAL,
      notes TEXT
    );

    -- Finance: Savings Goals
    CREATE TABLE IF NOT EXISTS savings_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL DEFAULT 0,
      deadline DATE,
      priority INTEGER DEFAULT 3,
      icon TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Books
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT,
      total_pages INTEGER,
      total_chapters INTEGER,
      current_page INTEGER DEFAULT 0,
      current_chapter INTEGER DEFAULT 0,
      category TEXT,
      status TEXT DEFAULT 'to_read',
      rating INTEGER,
      notes TEXT,
      cover_image TEXT,
      started_at DATE,
      completed_at DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Reading Log
    CREATE TABLE IF NOT EXISTS reading_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL,
      pages_read INTEGER,
      chapters_read INTEGER,
      minutes_read INTEGER,
      notes TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id)
    );

    -- Reading Assignments
    CREATE TABLE IF NOT EXISTS reading_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL,
      chapter_start INTEGER,
      chapter_end INTEGER,
      page_start INTEGER,
      page_end INTEGER,
      assigned_date DATE NOT NULL,
      completed INTEGER DEFAULT 0,
      FOREIGN KEY (book_id) REFERENCES books(id)
    );

    -- Business Ideas
    CREATE TABLE IF NOT EXISTS business_ideas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      problem TEXT,
      solution TEXT,
      target_market TEXT,
      revenue_model TEXT,
      competitors TEXT,
      category TEXT,
      potential_score INTEGER,
      status TEXT DEFAULT 'raw',
      resources TEXT,
      action_items TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Journal Entries
    CREATE TABLE IF NOT EXISTS journal_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      mood INTEGER,
      energy INTEGER,
      gratitude TEXT,
      wins TEXT,
      challenges TEXT,
      tomorrow_intentions TEXT,
      tags TEXT,
      entry_date DATE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(entry_date)
    );

    -- Mood Log
    CREATE TABLE IF NOT EXISTS mood_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mood INTEGER NOT NULL,
      energy INTEGER,
      anxiety INTEGER,
      stress INTEGER,
      notes TEXT,
      triggers TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Meditation Log
    CREATE TABLE IF NOT EXISTS meditation_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      duration_minutes INTEGER NOT NULL,
      type TEXT,
      notes TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Sleep Log
    CREATE TABLE IF NOT EXISTS sleep_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sleep_time DATETIME,
      wake_time DATETIME,
      duration_hours REAL,
      quality INTEGER,
      notes TEXT,
      logged_date DATE NOT NULL,
      UNIQUE(logged_date)
    );

    -- Water Intake
    CREATE TABLE IF NOT EXISTS water_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      glasses INTEGER DEFAULT 1,
      ml INTEGER,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Workout Log
    CREATE TABLE IF NOT EXISTS workout_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_type TEXT,
      exercises TEXT,
      duration_minutes INTEGER,
      calories_burned INTEGER,
      intensity INTEGER,
      notes TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Exercises Library
    CREATE TABLE IF NOT EXISTS exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      muscle_group TEXT,
      equipment TEXT,
      difficulty INTEGER,
      instructions TEXT,
      video_url TEXT,
      is_home_friendly INTEGER DEFAULT 1
    );

    -- Motivation: Quotes
    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote TEXT NOT NULL,
      author TEXT,
      category TEXT,
      is_favorite INTEGER DEFAULT 0,
      times_shown INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Motivation: YouTube Channels
    CREATE TABLE IF NOT EXISTS motivation_channels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel_id TEXT NOT NULL,
      channel_name TEXT,
      category TEXT,
      is_active INTEGER DEFAULT 1
    );

    -- Time Tracking
    CREATE TABLE IF NOT EXISTS time_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT,
      start_time DATETIME,
      end_time DATETIME,
      duration_minutes INTEGER,
      focus_score INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Daily Routines
    CREATE TABLE IF NOT EXISTS routines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT,
      items TEXT,
      target_duration_minutes INTEGER,
      is_active INTEGER DEFAULT 1
    );

    -- Experiments
    CREATE TABLE IF NOT EXISTS experiments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      hypothesis TEXT,
      category TEXT,
      variables TEXT,
      control TEXT,
      duration_days INTEGER,
      start_date DATE,
      end_date DATE,
      status TEXT DEFAULT 'planned',
      results TEXT,
      conclusion TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Experiment Data Points
    CREATE TABLE IF NOT EXISTS experiment_data (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      experiment_id INTEGER NOT NULL,
      metric_name TEXT,
      value REAL,
      notes TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (experiment_id) REFERENCES experiments(id)
    );

    -- Travel Bucket List
    CREATE TABLE IF NOT EXISTS travel_bucket_list (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      destination TEXT NOT NULL,
      country TEXT,
      type TEXT,
      priority INTEGER DEFAULT 3,
      estimated_budget REAL,
      best_time TEXT,
      notes TEXT,
      status TEXT DEFAULT 'wishlist',
      visited_at DATE
    );

    -- Experience Bucket List
    CREATE TABLE IF NOT EXISTS experience_bucket_list (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT,
      priority INTEGER DEFAULT 3,
      estimated_cost REAL,
      notes TEXT,
      status TEXT DEFAULT 'wishlist',
      completed_at DATE
    );

    -- Future Plans
    CREATE TABLE IF NOT EXISTS future_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT,
      timeframe TEXT,
      description TEXT,
      milestones TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Gamification: User Stats
    CREATE TABLE IF NOT EXISTS user_stats (
      id INTEGER PRIMARY KEY DEFAULT 1,
      xp INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      coins INTEGER DEFAULT 0,
      current_streak INTEGER DEFAULT 0,
      best_streak INTEGER DEFAULT 0,
      total_perfect_days INTEGER DEFAULT 0,
      achievements TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Gamification: Achievements
    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      xp_reward INTEGER DEFAULT 0,
      coin_reward INTEGER DEFAULT 0,
      criteria TEXT,
      rarity TEXT DEFAULT 'common'
    );

    -- Gamification: Daily Quests
    CREATE TABLE IF NOT EXISTS daily_quests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quest_date DATE NOT NULL,
      quests TEXT,
      completed_count INTEGER DEFAULT 0,
      total_count INTEGER DEFAULT 3,
      bonus_claimed INTEGER DEFAULT 0,
      UNIQUE(quest_date)
    );

    -- AI Chat History
    CREATE TABLE IF NOT EXISTS chat_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      tokens_used INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- User Notes (AI remembered preferences)
    CREATE TABLE IF NOT EXISTS user_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Templates
    CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT,
      content TEXT,
      is_system INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Settings
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Activity Log (for analytics)
    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action_type TEXT NOT NULL,
      entity_type TEXT,
      entity_id INTEGER,
      details TEXT,
      xp_earned INTEGER DEFAULT 0,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Initialize user profile if not exists
    INSERT OR IGNORE INTO user_profile (id) VALUES (1);

    -- Initialize user stats if not exists
    INSERT OR IGNORE INTO user_stats (id) VALUES (1);
  `);

  // Seed default finance categories
  const existingCategories = db.prepare('SELECT COUNT(*) as count FROM finance_categories').get() as { count: number };
  if (existingCategories.count === 0) {
    db.exec(`
      INSERT INTO finance_categories (name, type, icon, color) VALUES
      ('Salary', 'income', 'Briefcase', '#22c55e'),
      ('Freelance', 'income', 'Laptop', '#10b981'),
      ('Investment Returns', 'income', 'TrendingUp', '#14b8a6'),
      ('Other Income', 'income', 'Plus', '#06b6d4'),
      ('Food', 'expense', 'UtensilsCrossed', '#ef4444'),
      ('Transport', 'expense', 'Car', '#f97316'),
      ('Shopping', 'expense', 'ShoppingBag', '#eab308'),
      ('Bills', 'expense', 'Receipt', '#84cc16'),
      ('Entertainment', 'expense', 'Film', '#22c55e'),
      ('Health', 'expense', 'Heart', '#14b8a6'),
      ('Education', 'expense', 'GraduationCap', '#0ea5e9'),
      ('Personal Care', 'expense', 'Sparkles', '#8b5cf6'),
      ('Subscriptions', 'expense', 'CreditCard', '#a855f7'),
      ('Other', 'expense', 'MoreHorizontal', '#6b7280');
    `);
  }

  // Seed default quotes
  const existingQuotes = db.prepare('SELECT COUNT(*) as count FROM quotes').get() as { count: number };
  if (existingQuotes.count === 0) {
    db.exec(`
      INSERT INTO quotes (quote, author, category) VALUES
      ('The only bad workout is the one that didn''t happen.', 'Unknown', 'fitness'),
      ('Your body can stand almost anything. It''s your mind that you have to convince.', 'Unknown', 'fitness'),
      ('Discipline is choosing between what you want now and what you want most.', 'Abraham Lincoln', 'discipline'),
      ('The pain you feel today will be the strength you feel tomorrow.', 'Unknown', 'fitness'),
      ('Success is not final, failure is not fatal: it is the courage to continue that counts.', 'Winston Churchill', 'success'),
      ('The only way to do great work is to love what you do.', 'Steve Jobs', 'success'),
      ('Don''t count the days, make the days count.', 'Muhammad Ali', 'motivation'),
      ('The harder you work for something, the greater you''ll feel when you achieve it.', 'Unknown', 'success'),
      ('Wake up with determination. Go to bed with satisfaction.', 'Unknown', 'motivation'),
      ('Your limitation—it''s only your imagination.', 'Unknown', 'motivation'),
      ('Push yourself, because no one else is going to do it for you.', 'Unknown', 'motivation'),
      ('Great things never come from comfort zones.', 'Unknown', 'motivation'),
      ('Dream it. Wish it. Do it.', 'Unknown', 'motivation'),
      ('Success doesn''t just find you. You have to go out and get it.', 'Unknown', 'success'),
      ('The key to success is to focus on goals, not obstacles.', 'Unknown', 'success'),
      ('Believe you can and you''re halfway there.', 'Theodore Roosevelt', 'motivation'),
      ('It does not matter how slowly you go as long as you do not stop.', 'Confucius', 'motivation'),
      ('The body achieves what the mind believes.', 'Unknown', 'fitness'),
      ('Strive for progress, not perfection.', 'Unknown', 'fitness'),
      ('The only impossible journey is the one you never begin.', 'Tony Robbins', 'motivation');
    `);
  }

  // Seed motivation channels
  const existingChannels = db.prepare('SELECT COUNT(*) as count FROM motivation_channels').get() as { count: number };
  if (existingChannels.count === 0) {
    db.exec(`
      INSERT INTO motivation_channels (channel_id, channel_name, category) VALUES
      ('UCGy2ug1EwLuKJLUpjc1ZYwQ', 'Hamza', 'motivation'),
      ('UCkQO3QsgTpNTsOw6ujimT5Q', 'David Goggins', 'fitness'),
      ('UCJbPGzawDH1njbqV-D5HqKw', 'Tom Bilyeu', 'success'),
      ('UCe0TLA0EsQbE-MjuHXevj2A', 'JEOP', 'fitness'),
      ('UC295-Dw_tDNtZXFeAPAQKEw', 'Better Ideas', 'productivity');
    `);
  }

  // Seed achievements
  const existingAchievements = db.prepare('SELECT COUNT(*) as count FROM achievements').get() as { count: number };
  if (existingAchievements.count === 0) {
    db.exec(`
      INSERT INTO achievements (code, name, description, icon, xp_reward, rarity) VALUES
      ('first_weight', 'First Step', 'Log your first weight entry', 'Scale', 50, 'common'),
      ('week_streak', 'Week Warrior', 'Maintain a 7-day streak', 'Flame', 100, 'common'),
      ('month_streak', 'Monthly Master', 'Maintain a 30-day streak', 'Trophy', 500, 'rare'),
      ('first_goal', 'Goal Setter', 'Create your first goal', 'Target', 50, 'common'),
      ('goal_complete', 'Goal Crusher', 'Complete your first goal', 'CheckCircle', 100, 'common'),
      ('first_habit', 'Habit Builder', 'Create your first habit', 'Repeat', 50, 'common'),
      ('habit_streak_7', 'Habit Master', '7-day habit streak', 'Zap', 150, 'common'),
      ('habit_streak_30', 'Habit Legend', '30-day habit streak', 'Award', 500, 'rare'),
      ('first_book', 'Bookworm', 'Add your first book', 'BookOpen', 50, 'common'),
      ('book_complete', 'Scholar', 'Complete reading a book', 'GraduationCap', 200, 'rare'),
      ('first_expense', 'Money Tracker', 'Log your first expense', 'Wallet', 50, 'common'),
      ('budget_master', 'Budget Master', 'Stay under budget for a month', 'PiggyBank', 300, 'rare'),
      ('weight_loss_5', '5kg Down', 'Lose 5kg from starting weight', 'TrendingDown', 500, 'rare'),
      ('weight_loss_10', '10kg Champion', 'Lose 10kg from starting weight', 'Medal', 1000, 'epic'),
      ('perfect_day', 'Perfect Day', 'Complete all daily goals', 'Star', 100, 'common'),
      ('perfect_week', 'Perfect Week', '7 consecutive perfect days', 'Crown', 500, 'rare'),
      ('level_10', 'Rising Star', 'Reach level 10', 'Rocket', 200, 'common'),
      ('level_25', 'Pro Player', 'Reach level 25', 'Shield', 500, 'rare'),
      ('level_50', 'Elite', 'Reach level 50', 'Sword', 1000, 'epic'),
      ('level_100', 'Legendary', 'Reach level 100', 'Crown', 5000, 'legendary');
    `);
  }

  console.log('Database initialized successfully');
}

// Initialize on first import
initializeDatabase();

export default db;

// Helper functions
export function getProfile() {
  return db.prepare('SELECT * FROM user_profile WHERE id = 1').get();
}

export function updateProfile(data: Record<string, unknown>) {
  const fields = Object.keys(data);
  const values = Object.values(data);
  const setClause = fields.map(f => `${f} = ?`).join(', ');

  return db.prepare(`UPDATE user_profile SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = 1`).run(...values);
}

export function getUserStats() {
  return db.prepare('SELECT * FROM user_stats WHERE id = 1').get();
}

export function addXP(amount: number) {
  const stats = getUserStats() as { xp: number; level: number } | undefined;
  if (!stats) return;

  const newXP = stats.xp + amount;
  const newLevel = Math.floor(newXP / 100) + 1; // 100 XP per level

  db.prepare('UPDATE user_stats SET xp = ?, level = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1').run(newXP, newLevel);

  return { xp: newXP, level: newLevel, leveledUp: newLevel > stats.level };
}
