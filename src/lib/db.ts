import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';

const dbPath = path.join(process.cwd(), 'inventory.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'staff')),
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    category_id INTEGER REFERENCES categories(id),
    quantity INTEGER DEFAULT 0,
    location TEXT NOT NULL,
    reorder_threshold INTEGER DEFAULT 10,
    qr_image TEXT,
    qr_data TEXT,
    last_scanned_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER REFERENCES items(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id),
    action_type TEXT NOT NULL CHECK(action_type IN ('add', 'remove', 'move', 'adjust')),
    quantity_change INTEGER,
    quantity_before INTEGER,
    quantity_after INTEGER,
    location_from TEXT,
    location_to TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed data function
export async function seedDatabase() {
  // Check if users already exist
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@warehouse.com');
  if (existingUser) {
    return; // Already seeded
  }

  // Hash passwords
  const adminHash = await bcrypt.hash('password123', 10);
  const staffHash = await bcrypt.hash('password123', 10);

  // Insert demo users
  db.prepare(`
    INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)
  `).run('admin@warehouse.com', adminHash, 'admin', 'Admin User');

  db.prepare(`
    INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)
  `).run('staff@warehouse.com', staffHash, 'staff', 'Warehouse Staff');

  // Insert categories
  const categories = ['Electronics', 'Furniture', 'Office Supplies', 'Hardware', 'Other'];
  for (const cat of categories) {
    db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)').run(cat);
  }

  // Insert demo items
  const items = [
    ['Laptop Charger', 'ELEC-001', 1, 45, 'A-1', 10],
    ['USB Cable', 'ELEC-002', 1, 120, 'A-2', 20],
    ['Office Chair', 'FURN-001', 2, 8, 'B-1', 5],
    ['Desk Lamp', 'ELEC-003', 1, 15, 'A-3', 10],
    ['Notebooks', 'OFFC-001', 3, 200, 'C-1', 50],
    ['Screwdriver Set', 'HARD-001', 4, 7, 'D-1', 10],
    ['Monitor Stand', 'FURN-002', 2, 12, 'B-2', 5],
    ['HDMI Cable', 'ELEC-004', 1, 35, 'A-4', 15],
    ['File Organizer', 'OFFC-002', 3, 25, 'C-2', 10],
    ['Hammer', 'HARD-002', 4, 4, 'D-2', 5],
  ];

  const insertItem = db.prepare(`
    INSERT INTO items (name, sku, category_id, quantity, location, reorder_threshold) 
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const item of items) {
    insertItem.run(...item);
  }

  // Insert some demo transactions
  const now = new Date();
  const insertTransaction = db.prepare(`
    INSERT INTO transactions (item_id, user_id, action_type, quantity_change, quantity_before, quantity_after, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  // Add some varied transactions
  const transactionData = [
    [1, 1, 'add', 5, 40, 45, new Date(now.getTime() - 3600000).toISOString()],
    [2, 2, 'add', 20, 100, 120, new Date(now.getTime() - 7200000).toISOString()],
    [3, 1, 'remove', -2, 10, 8, new Date(now.getTime() - 10800000).toISOString()],
    [4, 2, 'add', 5, 10, 15, new Date(now.getTime() - 14400000).toISOString()],
    [5, 1, 'add', 50, 150, 200, new Date(now.getTime() - 18000000).toISOString()],
  ];

  for (const tx of transactionData) {
    insertTransaction.run(...tx);
  }
}

// User functions
export function getUserByEmail(email: string) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as {
    id: number;
    email: string;
    password_hash: string;
    role: string;
    name: string;
    created_at: string;
  } | undefined;
}

export function getUserById(id: number) {
  return db.prepare('SELECT id, email, role, name, created_at FROM users WHERE id = ?').get(id) as {
    id: number;
    email: string;
    role: string;
    name: string;
    created_at: string;
  } | undefined;
}

// Category functions
export function getAllCategories() {
  return db.prepare('SELECT * FROM categories').all() as {
    id: number;
    name: string;
    description: string | null;
  }[];
}

// Item functions
export function getAllItems() {
  return db.prepare(`
    SELECT items.*, categories.name as category_name 
    FROM items 
    LEFT JOIN categories ON items.category_id = categories.id
    ORDER BY items.created_at DESC
  `).all() as ItemWithCategory[];
}

export function getItemById(id: number) {
  return db.prepare(`
    SELECT items.*, categories.name as category_name 
    FROM items 
    LEFT JOIN categories ON items.category_id = categories.id
    WHERE items.id = ?
  `).get(id) as ItemWithCategory | undefined;
}

export function createItem(data: {
  name: string;
  sku: string;
  category_id: number;
  quantity: number;
  location: string;
  reorder_threshold: number;
  qr_image?: string;
  qr_data?: string;
}) {
  const result = db.prepare(`
    INSERT INTO items (name, sku, category_id, quantity, location, reorder_threshold, qr_image, qr_data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(data.name, data.sku, data.category_id, data.quantity, data.location, data.reorder_threshold, data.qr_image || null, data.qr_data || null);
  
  return getItemById(result.lastInsertRowid as number);
}

export function updateItem(id: number, data: Partial<{
  name: string;
  sku: string;
  category_id: number;
  quantity: number;
  location: string;
  reorder_threshold: number;
  qr_image: string;
  qr_data: string;
  last_scanned_at: string;
}>) {
  const fields = Object.keys(data).map(k => `${k} = ?`).join(', ');
  const values = Object.values(data);
  
  if (fields) {
    db.prepare(`UPDATE items SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(...values, id);
  }
  
  return getItemById(id);
}

export function deleteItem(id: number) {
  return db.prepare('DELETE FROM items WHERE id = ?').run(id);
}

export function getLowStockItems() {
  return db.prepare(`
    SELECT items.*, categories.name as category_name 
    FROM items 
    LEFT JOIN categories ON items.category_id = categories.id
    WHERE items.quantity <= items.reorder_threshold
    ORDER BY items.quantity ASC
  `).all() as ItemWithCategory[];
}

// Transaction functions
export function createTransaction(data: {
  item_id: number;
  user_id: number;
  action_type: 'add' | 'remove' | 'move' | 'adjust';
  quantity_change?: number;
  quantity_before?: number;
  quantity_after?: number;
  location_from?: string;
  location_to?: string;
  notes?: string;
}) {
  const result = db.prepare(`
    INSERT INTO transactions (item_id, user_id, action_type, quantity_change, quantity_before, quantity_after, location_from, location_to, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.item_id,
    data.user_id,
    data.action_type,
    data.quantity_change || null,
    data.quantity_before || null,
    data.quantity_after || null,
    data.location_from || null,
    data.location_to || null,
    data.notes || null
  );
  
  return result.lastInsertRowid;
}

export function getTransactions(filters?: {
  dateFrom?: string;
  dateTo?: string;
  actionType?: string;
  userId?: number;
}) {
  let query = `
    SELECT 
      transactions.*,
      users.name as user_name,
      items.name as item_name,
      items.sku as item_sku
    FROM transactions
    LEFT JOIN users ON transactions.user_id = users.id
    LEFT JOIN items ON transactions.item_id = items.id
    WHERE 1=1
  `;
  const params: (string | number)[] = [];

  if (filters?.dateFrom) {
    query += ' AND transactions.created_at >= ?';
    params.push(filters.dateFrom);
  }
  if (filters?.dateTo) {
    query += ' AND transactions.created_at <= ?';
    params.push(filters.dateTo);
  }
  if (filters?.actionType) {
    query += ' AND transactions.action_type = ?';
    params.push(filters.actionType);
  }
  if (filters?.userId) {
    query += ' AND transactions.user_id = ?';
    params.push(filters.userId);
  }

  query += ' ORDER BY transactions.created_at DESC LIMIT 100';

  return db.prepare(query).all(...params) as TransactionWithDetails[];
}

export function getRecentTransactions(limit = 20) {
  return db.prepare(`
    SELECT 
      transactions.*,
      users.name as user_name,
      items.name as item_name,
      items.sku as item_sku
    FROM transactions
    LEFT JOIN users ON transactions.user_id = users.id
    LEFT JOIN items ON transactions.item_id = items.id
    ORDER BY transactions.created_at DESC
    LIMIT ?
  `).all(limit) as TransactionWithDetails[];
}

// Stats functions
export function getStats() {
  const totalItems = db.prepare('SELECT COUNT(*) as count FROM items').get() as { count: number };
  const lowStockCount = db.prepare('SELECT COUNT(*) as count FROM items WHERE quantity <= reorder_threshold').get() as { count: number };
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const scansToday = db.prepare('SELECT COUNT(*) as count FROM transactions WHERE created_at >= ?').get(today.toISOString()) as { count: number };
  
  const activeUsers = db.prepare('SELECT COUNT(DISTINCT user_id) as count FROM transactions WHERE created_at >= ?').get(today.toISOString()) as { count: number };

  return {
    total_items: totalItems.count,
    low_stock_count: lowStockCount.count,
    scans_today: scansToday.count,
    active_users: activeUsers.count,
  };
}

export function getCategoryStats() {
  return db.prepare(`
    SELECT categories.name, COUNT(items.id) as count
    FROM categories
    LEFT JOIN items ON categories.id = items.category_id
    GROUP BY categories.id
    ORDER BY count DESC
  `).all() as { name: string; count: number }[];
}

export function getAllUsers() {
  return db.prepare('SELECT id, email, name, role FROM users').all() as {
    id: number;
    email: string;
    name: string;
    role: string;
  }[];
}

// Types
export interface ItemWithCategory {
  id: number;
  name: string;
  sku: string;
  category_id: number;
  category_name: string;
  quantity: number;
  location: string;
  reorder_threshold: number;
  qr_image: string | null;
  qr_data: string | null;
  last_scanned_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionWithDetails {
  id: number;
  item_id: number;
  user_id: number;
  action_type: string;
  quantity_change: number | null;
  quantity_before: number | null;
  quantity_after: number | null;
  location_from: string | null;
  location_to: string | null;
  notes: string | null;
  created_at: string;
  user_name: string;
  item_name: string;
  item_sku: string;
}

export default db;
