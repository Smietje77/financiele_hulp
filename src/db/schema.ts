import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'

export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  color: text('color').notNull().default('#6b7280'),
  keywords: text('keywords').notNull().default('[]'), // JSON array of keywords
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
})

export const transactions = sqliteTable('transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull(), // ISO date string
  amount: real('amount').notNull(),
  description: text('description').notNull(),
  counterparty: text('counterparty'), // Tegenrekening
  counterpartyName: text('counterparty_name'), // Naam/Omschrijving
  type: text('type'), // Af/Bij
  categoryId: integer('category_id').references(() => categories.id),
  rawData: text('raw_data'), // Original CSV row as JSON for reference
  importedAt: text('imported_at').notNull().default('CURRENT_TIMESTAMP'),
  hash: text('hash').notNull().unique(), // To prevent duplicate imports
})

export type Category = typeof categories.$inferSelect
export type NewCategory = typeof categories.$inferInsert
export type Transaction = typeof transactions.$inferSelect
export type NewTransaction = typeof transactions.$inferInsert
