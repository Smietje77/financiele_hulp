'use client'

import { useState, useEffect } from 'react'
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'

interface Transaction {
  id: number
  date: string
  amount: number
  description: string
  counterparty: string | null
  counterpartyName: string | null
  type: string | null
  categoryId: number | null
  categoryName: string | null
  categoryColor: string | null
}

interface Category {
  id: number
  name: string
  color: string
  keywords: string[]
}

interface TransactionListProps {
  refreshTrigger?: number
}

export function TransactionList({ refreshTrigger }: TransactionListProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories')
      const data = await res.json()
      setCategories(data)
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchTransactions = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '25',
        sortBy,
        sortOrder,
      })

      if (search) params.append('search', search)
      if (categoryFilter !== 'all') params.append('category', categoryFilter)

      const res = await fetch(`/api/transactions?${params}`)
      const data = await res.json()

      setTransactions(data.transactions)
      setTotalPages(data.pagination.totalPages)
      setTotal(data.pagination.total)
    } catch (error) {
      console.error('Error fetching transactions:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    fetchTransactions()
  }, [page, sortBy, sortOrder, categoryFilter, refreshTrigger])

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      setPage(1)
      fetchTransactions()
    }, 300)

    return () => clearTimeout(delayedSearch)
  }, [search])

  const handleCategoryChange = async (transactionId: number, categoryId: string) => {
    try {
      await fetch('/api/transactions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: transactionId,
          categoryId: categoryId === 'none' ? null : parseInt(categoryId),
        }),
      })
      fetchTransactions()
    } catch (error) {
      console.error('Error updating category:', error)
    }
  }

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('desc')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transacties</CardTitle>
        <CardDescription>
          {total} transacties gevonden
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Zoeken op omschrijving..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Categorie" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alle categorieën</SelectItem>
              <SelectItem value="uncategorized">Niet gecategoriseerd</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id.toString()}>
                  <span className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleSort('date')}
                >
                  <span className="flex items-center gap-1">
                    Datum
                    <ArrowUpDown className="h-4 w-4" />
                  </span>
                </TableHead>
                <TableHead>Omschrijving</TableHead>
                <TableHead
                  className="cursor-pointer hover:bg-gray-50 text-right"
                  onClick={() => toggleSort('amount')}
                >
                  <span className="flex items-center gap-1 justify-end">
                    Bedrag
                    <ArrowUpDown className="h-4 w-4" />
                  </span>
                </TableHead>
                <TableHead>Categorie</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                    Laden...
                  </TableCell>
                </TableRow>
              ) : transactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                    Geen transacties gevonden
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(tx.date)}
                    </TableCell>
                    <TableCell className="max-w-md">
                      <div className="truncate" title={tx.description}>
                        {tx.counterpartyName && (
                          <span className="font-medium">{tx.counterpartyName}</span>
                        )}
                        <p className="text-sm text-gray-500 truncate">
                          {tx.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <span
                        className={tx.amount >= 0 ? 'text-green-600' : 'text-red-600'}
                      >
                        {formatCurrency(tx.amount)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={tx.categoryId?.toString() || 'none'}
                        onValueChange={(value) => handleCategoryChange(tx.id, value)}
                      >
                        <SelectTrigger className="w-[150px] h-8">
                          <SelectValue>
                            {tx.categoryName ? (
                              <Badge
                                variant="secondary"
                                style={{ backgroundColor: (tx.categoryColor || '#6b7280') + '20', color: tx.categoryColor || '#6b7280' }}
                              >
                                {tx.categoryName}
                              </Badge>
                            ) : (
                              <span className="text-gray-400 flex items-center gap-1">
                                <Tag className="h-3 w-3" />
                                Geen
                              </span>
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Geen categorie</SelectItem>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id.toString()}>
                              <span className="flex items-center gap-2">
                                <span
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: cat.color }}
                                />
                                {cat.name}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-gray-500">
              Pagina {page} van {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Vorige
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
              >
                Volgende
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
