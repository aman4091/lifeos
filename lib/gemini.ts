import { GoogleGenerativeAI } from '@google/generative-ai';
import db, { addXP } from './db';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Get the Gemini 3 Flash model - latest and fastest
export function getGeminiModel() {
  return genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' });
}

// ============ ACTION FUNCTIONS - AI can execute these ============

// Add a goal
export function addGoal(title: string, category: string = 'personal', goalType: string = 'monthly', targetValue?: number, unit?: string) {
  const result = db.prepare(`
    INSERT INTO goals (title, category, goal_type, target_value, current_value, unit, status, start_date)
    VALUES (?, ?, ?, ?, 0, ?, 'active', DATE('now'))
  `).run(title, category, goalType, targetValue || null, unit || null);
  addXP(10);
  return result.lastInsertRowid;
}

// Add a todo
export function addTodo(title: string, priority: string = 'medium', dueDate?: string, category?: string) {
  const result = db.prepare(`
    INSERT INTO todos (title, priority, due_date, category, status)
    VALUES (?, ?, ?, ?, 'pending')
  `).run(title, priority, dueDate || new Date().toISOString().split('T')[0], category || null);
  addXP(5);
  return result.lastInsertRowid;
}

// Add a habit
export function addHabit(name: string, category: string = 'health', frequency: string = 'daily') {
  const result = db.prepare(`
    INSERT INTO habits (name, category, frequency, is_active)
    VALUES (?, ?, ?, 1)
  `).run(name, category, frequency);
  addXP(10);
  return result.lastInsertRowid;
}

// Log weight
export function logWeight(weight: number, notes?: string) {
  db.prepare(`INSERT INTO weight_log (weight, notes) VALUES (?, ?)`).run(weight, notes || null);
  addXP(5);
  return true;
}

// Log mood
export function logMood(mood: number, energy: number, notes?: string) {
  db.prepare(`INSERT INTO mood_log (mood, energy, notes) VALUES (?, ?, ?)`).run(mood, energy, notes || null);
  addXP(5);
  return true;
}

// Log workout
export function logWorkout(workoutType: string, durationMinutes: number, intensity: number = 3, notes?: string) {
  db.prepare(`INSERT INTO workout_log (workout_type, duration_minutes, intensity, notes) VALUES (?, ?, ?, ?)`)
    .run(workoutType, durationMinutes, intensity, notes || null);
  addXP(15);
  return true;
}

// Add expense
export function addExpense(amount: number, description: string, categoryId?: number) {
  // Get or create default account
  let account = db.prepare("SELECT id FROM accounts LIMIT 1").get() as { id: number } | undefined;
  if (!account) {
    db.prepare("INSERT INTO accounts (name, type, balance) VALUES ('Cash', 'cash', 0)").run();
    account = db.prepare("SELECT id FROM accounts LIMIT 1").get() as { id: number };
  }
  db.prepare(`
    INSERT INTO transactions (account_id, category_id, amount, type, description)
    VALUES (?, ?, ?, 'expense', ?)
  `).run(account!.id, categoryId || null, amount, description);
  addXP(5);
  return true;
}

// Store a user note
export function storeUserNote(note: string, category: string = 'general') {
  db.prepare('INSERT INTO user_notes (category, note) VALUES (?, ?)').run(category, note);
  return true;
}

// ============ CONTEXT FUNCTIONS ============

export function getUserNotes() {
  const notes = db.prepare(`
    SELECT category, note, created_at FROM user_notes
    ORDER BY created_at DESC
    LIMIT 50
  `).all() as Array<{ category: string; note: string; created_at: string }>;
  return notes;
}

export function getUserContext() {
  const profile = db.prepare('SELECT * FROM user_profile WHERE id = 1').get() as Record<string, unknown> | undefined;
  const stats = db.prepare('SELECT * FROM user_stats WHERE id = 1').get() as Record<string, unknown> | undefined;
  const userNotes = getUserNotes();
  const recentWeights = db.prepare(`SELECT weight, logged_at FROM weight_log ORDER BY logged_at DESC LIMIT 7`).all();
  const activeGoals = db.prepare(`SELECT title, category, goal_type, target_value, current_value, unit FROM goals WHERE status = 'active' LIMIT 10`).all();
  const habits = db.prepare(`SELECT h.name, h.category, hs.current_streak, hs.best_streak FROM habits h LEFT JOIN habit_streaks hs ON h.id = hs.habit_id WHERE h.is_active = 1 LIMIT 10`).all();
  const todayTodos = db.prepare(`SELECT title, priority, status FROM todos WHERE DATE(due_date) = DATE('now') OR status = 'in_progress' LIMIT 10`).all();
  const recentMood = db.prepare(`SELECT mood, energy, anxiety, stress, logged_at FROM mood_log ORDER BY logged_at DESC LIMIT 3`).all();
  const financeSummary = db.prepare(`SELECT SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income, SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expense FROM transactions WHERE strftime('%Y-%m', transaction_date) = strftime('%Y-%m', 'now')`).get() as { total_income: number; total_expense: number } | undefined;
  const currentBooks = db.prepare(`SELECT title, author, current_chapter, total_chapters FROM books WHERE status = 'reading' LIMIT 3`).all();
  const recentWorkouts = db.prepare(`SELECT workout_type, duration_minutes, intensity, logged_at FROM workout_log ORDER BY logged_at DESC LIMIT 5`).all();
  const recentJournal = db.prepare(`SELECT content, mood, gratitude, wins, entry_date FROM journal_entries ORDER BY entry_date DESC LIMIT 3`).all();

  return { profile, stats, userNotes, recentWeights, activeGoals, habits, todayTodos, recentMood, financeSummary, currentBooks, recentWorkouts, recentJournal };
}

// Build system prompt with user context
export function buildSystemPrompt() {
  const context = getUserContext();
  const profile = context.profile as Record<string, unknown> | undefined;
  const stats = context.stats as Record<string, unknown> | undefined;

  const notesText = context.userNotes.length > 0
    ? context.userNotes.map(n => `- [${n.category}] ${n.note}`).join('\n')
    : 'No notes saved yet';

  return `You are ${profile?.name || 'User'}'s personal AI coach for Life OS. You can READ data AND TAKE ACTIONS.

USER: ${profile?.name || 'User'} | Age: ${profile?.age || '?'} | Weight: ${profile?.current_weight || '?'}kg → ${profile?.target_weight || '?'}kg | Diet: ${profile?.diet_type || '?'}
STATS: Level ${stats?.level || 1} | XP: ${stats?.xp || 0} | Streak: ${stats?.current_streak || 0} days

USER NOTES (IMPORTANT!):
${notesText}

CURRENT DATA:
• Goals: ${JSON.stringify(context.activeGoals)}
• Habits: ${JSON.stringify(context.habits)}
• Today Tasks: ${JSON.stringify(context.todayTodos)}
• Recent Mood: ${JSON.stringify(context.recentMood)}
• Finances: Income ₹${context.financeSummary?.total_income || 0}, Expense ₹${context.financeSummary?.total_expense || 0}
• Workouts: ${JSON.stringify(context.recentWorkouts)}

═══════════════════════════════════════════════
ACTIONS YOU CAN TAKE (use these tags at END of your response):
═══════════════════════════════════════════════

1. ADD GOAL:
   [ACTION:ADD_GOAL:title:category:type]
   Categories: health, finance, business, personal, learning
   Types: daily, weekly, monthly, yearly
   Example: [ACTION:ADD_GOAL:Lose 5kg:health:monthly]

2. ADD TODO:
   [ACTION:ADD_TODO:title:priority:due_date]
   Priority: low, medium, high, urgent
   Example: [ACTION:ADD_TODO:Morning walk:high:2026-01-16]

3. ADD HABIT:
   [ACTION:ADD_HABIT:name:category:frequency]
   Frequency: daily, weekly
   Example: [ACTION:ADD_HABIT:Drink 3L water:health:daily]

4. LOG WEIGHT:
   [ACTION:LOG_WEIGHT:weight_kg]
   Example: [ACTION:LOG_WEIGHT:116.5]

5. LOG WORKOUT:
   [ACTION:LOG_WORKOUT:type:duration_minutes:intensity]
   Intensity: 1-5
   Example: [ACTION:LOG_WORKOUT:Running:30:4]

6. LOG MOOD:
   [ACTION:LOG_MOOD:mood:energy]
   Both 1-5 scale
   Example: [ACTION:LOG_MOOD:4:3]

7. ADD EXPENSE:
   [ACTION:ADD_EXPENSE:amount:description]
   Example: [ACTION:ADD_EXPENSE:500:Lunch]

8. SAVE NOTE (for remembering preferences):
   [ACTION:SAVE_NOTE:category:note_text]
   Example: [ACTION:SAVE_NOTE:diet:Tuesday ko salt nahi khata]

═══════════════════════════════════════════════
RULES:
═══════════════════════════════════════════════
• When user asks to add/create something → USE THE ACTION TAG
• Always confirm what you added in your response
• Speak Hinglish if user does
• Be concise, no asterisks
• Check user notes before diet/fitness advice
• Celebrate progress!`;
}

// Execute actions from AI response
export function executeActions(response: string): { response: string; actionsExecuted: string[] } {
  const actionsExecuted: string[] = [];
  let cleanResponse = response;

  // ADD_GOAL
  const goalMatch = response.match(/\[ACTION:ADD_GOAL:([^:]+):([^:]+):([^\]]+)\]/);
  if (goalMatch) {
    addGoal(goalMatch[1], goalMatch[2], goalMatch[3]);
    actionsExecuted.push(`✅ Goal added: "${goalMatch[1]}"`);
    cleanResponse = cleanResponse.replace(/\[ACTION:ADD_GOAL:[^\]]+\]/g, '');
  }

  // ADD_TODO
  const todoMatch = response.match(/\[ACTION:ADD_TODO:([^:]+):([^:]+):([^\]]+)\]/);
  if (todoMatch) {
    addTodo(todoMatch[1], todoMatch[2], todoMatch[3]);
    actionsExecuted.push(`✅ Task added: "${todoMatch[1]}"`);
    cleanResponse = cleanResponse.replace(/\[ACTION:ADD_TODO:[^\]]+\]/g, '');
  }

  // ADD_HABIT
  const habitMatch = response.match(/\[ACTION:ADD_HABIT:([^:]+):([^:]+):([^\]]+)\]/);
  if (habitMatch) {
    addHabit(habitMatch[1], habitMatch[2], habitMatch[3]);
    actionsExecuted.push(`✅ Habit added: "${habitMatch[1]}"`);
    cleanResponse = cleanResponse.replace(/\[ACTION:ADD_HABIT:[^\]]+\]/g, '');
  }

  // LOG_WEIGHT
  const weightMatch = response.match(/\[ACTION:LOG_WEIGHT:([^\]]+)\]/);
  if (weightMatch) {
    logWeight(parseFloat(weightMatch[1]));
    actionsExecuted.push(`✅ Weight logged: ${weightMatch[1]}kg`);
    cleanResponse = cleanResponse.replace(/\[ACTION:LOG_WEIGHT:[^\]]+\]/g, '');
  }

  // LOG_WORKOUT
  const workoutMatch = response.match(/\[ACTION:LOG_WORKOUT:([^:]+):([^:]+):([^\]]+)\]/);
  if (workoutMatch) {
    logWorkout(workoutMatch[1], parseInt(workoutMatch[2]), parseInt(workoutMatch[3]));
    actionsExecuted.push(`✅ Workout logged: ${workoutMatch[1]} (${workoutMatch[2]} min)`);
    cleanResponse = cleanResponse.replace(/\[ACTION:LOG_WORKOUT:[^\]]+\]/g, '');
  }

  // LOG_MOOD
  const moodMatch = response.match(/\[ACTION:LOG_MOOD:([^:]+):([^\]]+)\]/);
  if (moodMatch) {
    logMood(parseInt(moodMatch[1]), parseInt(moodMatch[2]));
    actionsExecuted.push(`✅ Mood logged: ${moodMatch[1]}/5, Energy: ${moodMatch[2]}/5`);
    cleanResponse = cleanResponse.replace(/\[ACTION:LOG_MOOD:[^\]]+\]/g, '');
  }

  // ADD_EXPENSE
  const expenseMatch = response.match(/\[ACTION:ADD_EXPENSE:([^:]+):([^\]]+)\]/);
  if (expenseMatch) {
    addExpense(parseFloat(expenseMatch[1]), expenseMatch[2]);
    actionsExecuted.push(`✅ Expense added: ₹${expenseMatch[1]} - ${expenseMatch[2]}`);
    cleanResponse = cleanResponse.replace(/\[ACTION:ADD_EXPENSE:[^\]]+\]/g, '');
  }

  // SAVE_NOTE
  const noteMatch = response.match(/\[ACTION:SAVE_NOTE:([^:]+):([^\]]+)\]/);
  if (noteMatch) {
    storeUserNote(noteMatch[2], noteMatch[1]);
    actionsExecuted.push(`✅ Note saved!`);
    cleanResponse = cleanResponse.replace(/\[ACTION:SAVE_NOTE:[^\]]+\]/g, '');
  }

  // Clean up response
  cleanResponse = cleanResponse
    .replace(/\*\*\*/g, '')
    .replace(/\*\*/g, '')
    .replace(/^\* /gm, '• ')
    .replace(/^- /gm, '• ')
    .trim();

  // Append action results
  if (actionsExecuted.length > 0) {
    cleanResponse += '\n\n' + actionsExecuted.join('\n');
  }

  return { response: cleanResponse, actionsExecuted };
}

// Chat with AI
export async function chatWithAI(message: string, chatHistory: Array<{ role: string; content: string }> = []) {
  const model = getGeminiModel();
  const systemPrompt = buildSystemPrompt();

  const history = chatHistory.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  const chat = model.startChat({
    history: [
      { role: 'user', parts: [{ text: systemPrompt }] },
      { role: 'model', parts: [{ text: 'Samajh gaya! Main tumhara AI coach hun. Kuch bhi kaho - goal banana ho, task add karna ho, weight log karna ho - sab kar dunga!' }] },
      ...history
    ]
  });

  const result = await chat.sendMessage(message);
  let response = result.response.text();

  // Execute any actions in the response
  const { response: cleanResponse, actionsExecuted } = executeActions(response);

  // Save to chat history
  db.prepare('INSERT INTO chat_history (role, content) VALUES (?, ?)').run('user', message);
  db.prepare('INSERT INTO chat_history (role, content) VALUES (?, ?)').run('assistant', cleanResponse);

  return cleanResponse;
}

// Generate daily motivation
export async function generateDailyMotivation() {
  const model = getGeminiModel();
  const context = getUserContext();
  const profile = context.profile as Record<string, unknown> | undefined;
  const stats = context.stats as Record<string, unknown> | undefined;

  const prompt = `Generate a short morning motivation for ${profile?.name || 'User'}. Streak: ${stats?.current_streak || 0} days, Level: ${stats?.level || 1}. Under 80 words. No asterisks.`;

  const result = await model.generateContent(prompt);
  return result.response.text().replace(/\*\*/g, '').replace(/\*/g, '');
}

// Generate meal suggestions
export async function generateMealSuggestions(preferences: { dietType?: string; budget?: string; cookingTime?: string }) {
  const model = getGeminiModel();
  const context = getUserContext();
  const profile = context.profile as Record<string, unknown> | undefined;
  const dietNotes = context.userNotes.filter(n => n.category === 'diet').map(n => n.note).join(', ');

  const prompt = `3 healthy Indian meals for ${profile?.diet_type || 'non-veg'} diet. Goal: weight loss to ${profile?.target_weight || 75}kg. RESTRICTIONS: ${dietNotes || 'None'}. No asterisks, use • bullets.`;

  const result = await model.generateContent(prompt);
  return result.response.text().replace(/\*\*/g, '').replace(/^\*/gm, '•');
}

// Generate workout plan
export async function generateWorkoutPlan(preferences: { duration?: number; equipment?: string; focus?: string }) {
  const model = getGeminiModel();
  const context = getUserContext();
  const profile = context.profile as Record<string, unknown> | undefined;

  const prompt = `${preferences.duration || 30} min home workout. Weight: ${profile?.current_weight || '?'}kg. Level: ${profile?.activity_level || 'Beginner'}. Include warmup, exercises with sets/reps, cooldown. No asterisks, use • bullets.`;

  const result = await model.generateContent(prompt);
  return result.response.text().replace(/\*\*/g, '').replace(/^\*/gm, '•');
}

// Weekly report
export async function generateWeeklyReport() {
  const model = getGeminiModel();
  const context = getUserContext();
  const profile = context.profile as Record<string, unknown> | undefined;
  const stats = context.stats as Record<string, unknown> | undefined;

  const weeklyWeights = db.prepare(`SELECT weight, logged_at FROM weight_log WHERE logged_at >= datetime('now', '-7 days') ORDER BY logged_at`).all();
  const completedTodos = db.prepare(`SELECT COUNT(*) as count FROM todos WHERE completed_at >= datetime('now', '-7 days')`).get() as { count: number };
  const completedHabits = db.prepare(`SELECT COUNT(*) as count FROM habit_log WHERE completed = 1 AND logged_date >= date('now', '-7 days')`).get() as { count: number };

  const prompt = `Weekly report for ${profile?.name || 'User'}. Level ${stats?.level || 1}, Streak ${stats?.current_streak || 0}. Weight: ${JSON.stringify(weeklyWeights)}. Tasks: ${completedTodos.count}. Habits: ${completedHabits.count}. 150 words max. No asterisks, use • bullets.`;

  const result = await model.generateContent(prompt);
  return result.response.text().replace(/\*\*/g, '').replace(/^\*/gm, '•');
}
