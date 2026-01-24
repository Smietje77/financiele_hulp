import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { transactions, categories } from '@/db/schema'
import { eq, sql, and, gte, lte, gt, lt } from 'drizzle-orm'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Build date conditions
    const conditions = []
    if (startDate) conditions.push(gte(transactions.date, startDate))
    if (endDate) conditions.push(lte(transactions.date, endDate))

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    // Total income and expenses
    const totals = await db
      .select({
        income: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.amount} > 0 THEN ${transactions.amount} ELSE 0 END), 0)`,
        expenses: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.amount} < 0 THEN ABS(${transactions.amount}) ELSE 0 END), 0)`,
        balance: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
        count: sql<number>`COUNT(*)`,
      })
      .from(transactions)
      .where(whereClause)

    // Totals by category (expenses only)
    const byCategory = await db
      .select({
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        categoryColor: categories.color,
        total: sql<number>`COALESCE(SUM(ABS(${transactions.amount})), 0)`,
        count: sql<number>`COUNT(*)`,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(
        conditions.length > 0
          ? and(lt(transactions.amount, 0), ...conditions)
          : lt(transactions.amount, 0)
      )
      .groupBy(transactions.categoryId)
      .orderBy(sql`total DESC`)

    // Monthly totals
    const byMonth = await db
      .select({
        month: sql<string>`strftime('%Y-%m', ${transactions.date})`,
        income: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.amount} > 0 THEN ${transactions.amount} ELSE 0 END), 0)`,
        expenses: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.amount} < 0 THEN ABS(${transactions.amount}) ELSE 0 END), 0)`,
        balance: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
      })
      .from(transactions)
      .where(whereClause)
      .groupBy(sql`strftime('%Y-%m', ${transactions.date})`)
      .orderBy(sql`month ASC`)

    // Recent transactions
    const recentTransactions = await db
      .select({
        id: transactions.id,
        date: transactions.date,
        amount: transactions.amount,
        description: transactions.description,
        categoryName: categories.name,
        categoryColor: categories.color,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(whereClause)
      .orderBy(sql`${transactions.date} DESC`)
      .limit(10)

    // Top expenses
    const topExpenses = await db
      .select({
        id: transactions.id,
        date: transactions.date,
        amount: transactions.amount,
        description: transactions.description,
        categoryName: categories.name,
        categoryColor: categories.color,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(
        conditions.length > 0
          ? and(lt(transactions.amount, 0), ...conditions)
          : lt(transactions.amount, 0)
      )
      .orderBy(sql`${transactions.amount} ASC`)
      .limit(5)

    return NextResponse.json({
      totals: totals[0],
      byCategory: byCategory.map(c => ({
        ...c,
        categoryName: c.categoryName || 'Niet gecategoriseerd',
        categoryColor: c.categoryColor || '#6b7280',
      })),
      byMonth,
      recentTransactions,
      topExpenses,
    })
  } catch (error) {
    console.error('Error fetching dashboard data:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden' },
      { status: 500 }
    )
  }
}
