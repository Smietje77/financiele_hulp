import Papa from 'papaparse'
import crypto from 'crypto'

export interface ParsedTransaction {
  date: string
  amount: number
  description: string
  counterparty: string | null
  counterpartyName: string | null
  type: 'Af' | 'Bij' | string
  rawData: string
  hash: string
}

interface INGCSVRow {
  Datum: string
  'Naam / Omschrijving': string
  Rekening: string
  Tegenrekening: string
  Code: string
  'Af Bij': string
  'Bedrag (EUR)': string
  Mutatiesoort: string
  Mededelingen: string
}

function parseINGDate(dateStr: string): string {
  // ING uses format YYYYMMDD
  if (dateStr.length === 8) {
    const year = dateStr.substring(0, 4)
    const month = dateStr.substring(4, 6)
    const day = dateStr.substring(6, 8)
    return `${year}-${month}-${day}`
  }
  // Try to parse other formats
  const date = new Date(dateStr)
  if (!isNaN(date.getTime())) {
    return date.toISOString().split('T')[0]
  }
  return dateStr
}

function parseINGAmount(amountStr: string): number {
  // ING uses comma as decimal separator
  const cleanAmount = amountStr
    .replace(/\./g, '') // Remove thousand separators
    .replace(',', '.') // Replace decimal comma with dot
    .trim()
  return parseFloat(cleanAmount)
}

function generateHash(row: INGCSVRow): string {
  const hashInput = `${row.Datum}|${row['Naam / Omschrijving']}|${row.Rekening}|${row.Tegenrekening}|${row['Bedrag (EUR)']}|${row['Af Bij']}|${row.Mededelingen}`
  return crypto.createHash('sha256').update(hashInput).digest('hex').substring(0, 32)
}

export function parseINGCSV(csvContent: string): ParsedTransaction[] {
  const result = Papa.parse<INGCSVRow>(csvContent, {
    header: true,
    skipEmptyLines: true,
    delimiter: ';', // ING uses semicolon as delimiter
  })

  if (result.errors.length > 0) {
    console.warn('CSV parsing warnings:', result.errors)
  }

  const transactions: ParsedTransaction[] = []

  for (const row of result.data) {
    // Skip rows without required fields
    if (!row.Datum || !row['Bedrag (EUR)']) {
      continue
    }

    const amount = parseINGAmount(row['Bedrag (EUR)'])
    const type = row['Af Bij']

    // Make amount negative for 'Af' (debit) transactions
    const signedAmount = type === 'Af' ? -Math.abs(amount) : Math.abs(amount)

    // Combine all description fields
    const description = [
      row['Naam / Omschrijving'],
      row.Mutatiesoort,
      row.Mededelingen
    ].filter(Boolean).join(' - ')

    transactions.push({
      date: parseINGDate(row.Datum),
      amount: signedAmount,
      description: description || 'Geen omschrijving',
      counterparty: row.Tegenrekening || null,
      counterpartyName: row['Naam / Omschrijving'] || null,
      type: type,
      rawData: JSON.stringify(row),
      hash: generateHash(row),
    })
  }

  return transactions
}

// PDF parsing for ING statements
export async function parseINGPDF(pdfBuffer: Buffer): Promise<ParsedTransaction[]> {
  // Dynamic import to avoid issues with SSR
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require('pdf-parse')

  const data = await pdfParse(pdfBuffer)
  const text = data.text as string

  const transactions: ParsedTransaction[] = []

  // ING PDF format typically has transactions in a table format
  // This is a simplified parser - actual ING PDFs may vary
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)

  // Pattern for date (DD-MM-YYYY or DD/MM/YYYY)
  const datePattern = /(\d{2}[-/]\d{2}[-/]\d{4})/
  // Pattern for amount (Dutch format: 1.234,56 or -1.234,56)
  const amountPattern = /([+-]?\s*\d{1,3}(?:\.\d{3})*,\d{2})/g

  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const dateMatch = line.match(datePattern)

    if (dateMatch) {
      // Found a potential transaction line
      const dateParts = dateMatch[1].split(/[-/]/)
      const isoDate = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`

      // Look for amount in this line or next few lines
      let amountMatch = line.match(amountPattern)
      let description = line.replace(datePattern, '').trim()

      // Check next lines for more description or amount
      let j = i + 1
      while (j < lines.length && j < i + 3) {
        if (!lines[j].match(datePattern)) {
          const nextAmountMatch = lines[j].match(amountPattern)
          if (nextAmountMatch && !amountMatch) {
            amountMatch = nextAmountMatch
          }
          description += ' ' + lines[j]
        } else {
          break
        }
        j++
      }

      if (amountMatch && amountMatch.length > 0) {
        const amountStr = amountMatch[amountMatch.length - 1]
          .replace(/\s/g, '')
          .replace(/\./g, '')
          .replace(',', '.')

        const amount = parseFloat(amountStr)

        if (!isNaN(amount)) {
          const hash = crypto.createHash('sha256')
            .update(`${isoDate}|${description}|${amount}`)
            .digest('hex')
            .substring(0, 32)

          transactions.push({
            date: isoDate,
            amount: amount,
            description: description.replace(amountPattern, '').trim() || 'Geen omschrijving',
            counterparty: null,
            counterpartyName: null,
            type: amount < 0 ? 'Af' : 'Bij',
            rawData: JSON.stringify({ line, followingLines: lines.slice(i + 1, j) }),
            hash: hash,
          })
        }
      }
    }
    i++
  }

  return transactions
}
