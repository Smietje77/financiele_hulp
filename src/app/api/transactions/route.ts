import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { transactions, categories } from '@/db/schema'
import { eq, like, and, gte, lte, desc, asc, or, sql } from 'drizzle-orm'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const search = searchParams.get('search') || ''
    const categoryId = searchParams.get('category')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const sortBy = searchParams.get('sortBy') || 'date'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    // Build conditions
    const conditions = []

    if (search) {
      conditions.push(
        or(
          like(transactions.description, `%${search}%`),
          like(transactions.counterpartyName, `%${search}%`)
        )
      )
    }

    if (categoryId && categoryId !== 'all') {
      if (categoryId === 'uncategorized') {
        conditions.push(sql`${transactions.categoryId} IS NULL`)
      } else {
        conditions.push(eq(transactions.categoryId, parseInt(categoryId)))
      }
    }

    if (startDate) {
      conditions.push(gte(transactions.date, startDate))
    }

    if (endDate) {
      conditions.push(lte(transactions.date, endDate))
    }

    // Get total count
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(conditions.length > 0 ? and(...conditions) : undefined)

    const total = countResult[0].count

    // Get transactions with category info
    const offset = (page - 1) * limit
    const orderColumn = sortBy === 'amount' ? transactions.amount : transactions.date
    const orderDirection = sortOrder === 'asc' ? asc : desc

    const results = await db
      .select({
        id: transactions.id,
        date: transactions.date,
        amount: transactions.amount,
        description: transactions.description,
        counterparty: transactions.counterparty,
        counterpartyName: transactions.counterpartyName,
        type: transactions.type,
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        categoryColor: categories.color,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(orderDirection(orderColumn))
      .limit(limit)
      .offset(offset)

    return NextResponse.json({
      transactions: results,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, categoryId } = body

    if (!id) {
      return NextResponse.json({ error: 'Transaction ID is required' }, { status: 400 })
    }

    await db
      .update(transactions)
      .set({ categoryId: categoryId || null })
      .where(eq(transactions.id, id))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating transaction:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (id) {
      await db.delete(transactions).where(eq(transactions.id, parseInt(id)))
    } else {
      // Delete all transactions
      await db.delete(transactions)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting transactions:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden' },
      { status: 500 }
    )
  }
}
