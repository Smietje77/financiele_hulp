import Database from 'better-sqlite3'
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import * as schema from './schema'
import path from 'path'
import fs from 'fs'

let _db: BetterSQLite3Database<typeof schema> | null = null
let _sqlite: Database.Database | null = null

function getDbPath() {
  const dataDir = path.join(process.cwd(), 'data')
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
  return path.join(dataDir, 'financiele_hulp.db')
}

function initializeDatabase(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#6b7280',
      keywords TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT NOT NULL,
      counterparty TEXT,
      counterparty_name TEXT,
      type TEXT,
      category_id INTEGER REFERENCES categories(id),
      raw_data TEXT,
      imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      hash TEXT NOT NULL UNIQUE
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_amount ON transactions(amount);
  `)

  // Insert default categories if they don't exist
  const defaultCategories = [
    { name: 'Boodschappen', color: '#22c55e', keywords: ['albert heijn', 'ah ', 'jumbo', 'lidl', 'aldi', 'plus', 'dirk', 'coop'] },
    { name: 'Wonen', color: '#3b82f6', keywords: ['huur', 'hypotheek', 'energie', 'gas', 'water', 'eneco', 'vattenfall', 'essent'] },
    { name: 'Transport', color: '#f59e0b', keywords: ['ns ', 'ov-chipkaart', 'shell', 'bp ', 'tinq', 'esso', 'tankstation', 'parkeren'] },
    { name: 'Verzekeringen', color: '#8b5cf6', keywords: ['verzekering', 'zorgverzekering', 'centraal beheer', 'nationale nederlanden'] },
    { name: 'Abonnementen', color: '#ec4899', keywords: ['netflix', 'spotify', 'kpn', 'vodafone', 'ziggo', 't-mobile', 'tele2'] },
    { name: 'Horeca', color: '#f97316', keywords: ['restaurant', 'cafe', 'thuisbezorgd', 'uber eats', 'deliveroo'] },
    { name: 'Gezondheid', color: '#14b8a6', keywords: ['apotheek', 'huisarts', 'tandarts', 'ziekenhuis', 'fysiotherapie'] },
    { name: 'Salaris', color: '#10b981', keywords: ['salaris', 'loon', 'uitbetaling'] },
    { name: 'Overig', color: '#6b7280', keywords: [] },
  ]

  const insertCategory = sqlite.prepare(`
    INSERT OR IGNORE INTO categories (name, color, keywords) VALUES (?, ?, ?)
  `)

  for (const cat of defaultCategories) {
    insertCategory.run(cat.name, cat.color, JSON.stringify(cat.keywords))
  }
}

export function getDb() {
  if (!_db) {
    const dbPath = getDbPath()
    _sqlite = new Database(dbPath)
    _sqlite.pragma('journal_mode = WAL')
    _db = drizzle(_sqlite, { schema })
    initializeDatabase(_sqlite)
  }
  return _db
}

// For backwards compatibility
export const db = {
  get select() { return getDb().select.bind(getDb()) },
  get insert() { return getDb().insert.bind(getDb()) },
  get update() { return getDb().update.bind(getDb()) },
  get delete() { return getDb().delete.bind(getDb()) },
}
