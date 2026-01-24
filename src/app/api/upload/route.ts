import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { transactions, categories } from '@/db/schema'
import { parseINGCSV, parseINGPDF } from '@/lib/ing-parser'
import { eq, like, or } from 'drizzle-orm'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'Geen bestand geüpload' }, { status: 400 })
    }

    const fileName = file.name.toLowerCase()
    let parsedTransactions

    if (fileName.endsWith('.csv')) {
      const text = await file.text()
      parsedTransactions = parseINGCSV(text)
    } else if (fileName.endsWith('.pdf')) {
      const buffer = Buffer.from(await file.arrayBuffer())
      parsedTransactions = await parseINGPDF(buffer)
    } else {
      return NextResponse.json(
        { error: 'Ongeldig bestandsformaat. Gebruik CSV of PDF.' },
        { status: 400 }
      )
    }

    if (parsedTransactions.length === 0) {
      return NextResponse.json(
        { error: 'Geen transacties gevonden in het bestand' },
        { status: 400 }
      )
    }

    // Get all categories with their keywords for auto-categorization
    const allCategories = await db.select().from(categories)

    let imported = 0
    let skipped = 0

    for (const tx of parsedTransactions) {
      // Check if transaction already exists (by hash)
      const existing = await db.select()
        .from(transactions)
        .where(eq(transactions.hash, tx.hash))
        .limit(1)

      if (existing.length > 0) {
        skipped++
        continue
      }

      // Auto-categorize based on keywords
      let categoryId: number | null = null
      const descriptionLower = tx.description.toLowerCase()

      for (const cat of allCategories) {
        const keywords = JSON.parse(cat.keywords as string) as string[]
        for (const keyword of keywords) {
          if (keyword && descriptionLower.includes(keyword.toLowerCase())) {
            categoryId = cat.id
            break
          }
        }
        if (categoryId) break
      }

      // Insert the transaction
      await db.insert(transactions).values({
        date: tx.date,
        amount: tx.amount,
        description: tx.description,
        counterparty: tx.counterparty,
        counterpartyName: tx.counterpartyName,
        type: tx.type,
        categoryId: categoryId,
        rawData: tx.rawData,
        hash: tx.hash,
      })

      imported++
    }

    return NextResponse.json({
      success: true,
      message: `${imported} transacties geïmporteerd, ${skipped} duplicaten overgeslagen`,
      imported,
      skipped,
      total: parsedTransactions.length,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Er is een fout opgetreden bij het verwerken van het bestand' },
      { status: 500 }
    )
  }
}
