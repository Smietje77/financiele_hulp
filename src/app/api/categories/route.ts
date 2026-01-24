import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { categories, transactions } from '@/db/schema'
import { eq, like, sql } from 'drizzle-orm'

export async function GET() {
  try {
    const allCategories = await db.select().from(categories)

    // Parse keywords from JSON string
    const parsed = allCategories.map(cat => ({
      ...cat,
      keywords: JSON.parse(cat.keywords as string) as string[],
    }))

    return NextResponse.json(parsed)
  } catch (error) {
    console.error('Error fetching categories:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, color, keywords } = body

    if (!name) {
      return NextResponse.json({ error: 'Naam is verplicht' }, { status: 400 })
    }

    const result = await db.insert(categories).values({
      name,
      color: color || '#6b7280',
      keywords: JSON.stringify(keywords || []),
    }).returning()

    return NextResponse.json(result[0])
  } catch (error: any) {
    if (error.message?.includes('UNIQUE constraint failed')) {
      return NextResponse.json(
        { error: 'Een categorie met deze naam bestaat al' },
        { status: 400 }
      )
    }
    console.error('Error creating category:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, color, keywords } = body

    if (!id) {
      return NextResponse.json({ error: 'ID is verplicht' }, { status: 400 })
    }

    const updateData: any = {}
    if (name !== undefined) updateData.name = name
    if (color !== undefined) updateData.color = color
    if (keywords !== undefined) updateData.keywords = JSON.stringify(keywords)

    await db.update(categories).set(updateData).where(eq(categories.id, id))

    // Re-categorize transactions based on new keywords
    if (keywords !== undefined) {
      await recategorizeTransactions()
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating category:', error)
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

    if (!id) {
      return NextResponse.json({ error: 'ID is verplicht' }, { status: 400 })
    }

    // Set categoryId to null for transactions in this category
    await db
      .update(transactions)
      .set({ categoryId: null })
      .where(eq(transactions.categoryId, parseInt(id)))

    // Delete the category
    await db.delete(categories).where(eq(categories.id, parseInt(id)))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting category:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden' },
      { status: 500 }
    )
  }
}

async function recategorizeTransactions() {
  // Get all categories with keywords
  const allCategories = await db.select().from(categories)

  // Get all uncategorized transactions
  const uncategorized = await db
    .select()
    .from(transactions)
    .where(sql`${transactions.categoryId} IS NULL`)

  for (const tx of uncategorized) {
    const descriptionLower = tx.description.toLowerCase()

    for (const cat of allCategories) {
      const keywords = JSON.parse(cat.keywords as string) as string[]
      for (const keyword of keywords) {
        if (keyword && descriptionLower.includes(keyword.toLowerCase())) {
          await db
            .update(transactions)
            .set({ categoryId: cat.id })
            .where(eq(transactions.id, tx.id))
          break
        }
      }
    }
  }
}
