'use client'

import { useState, useEffect } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { TrendingUp, TrendingDown, Wallet, ArrowDownCircle, ArrowUpCircle } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatDate } from '@/lib/utils'

interface DashboardData {
  totals: {
    income: number
    expenses: number
    balance: number
    count: number
  }
  byCategory: Array<{
    categoryId: number | null
    categoryName: string
    categoryColor: string
    total: number
    count: number
  }>
  byMonth: Array<{
    month: string
    income: number
    expenses: number
    balance: number
  }>
  recentTransactions: Array<{
    id: number
    date: string
    amount: number
    description: string
    categoryName: string | null
    categoryColor: string | null
  }>
  topExpenses: Array<{
    id: number
    date: string
    amount: number
    description: string
    categoryName: string | null
    categoryColor: string | null
  }>
}

interface DashboardProps {
  refreshTrigger?: number
}

export function Dashboard({ refreshTrigger }: DashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchDashboard = async () => {
    try {
      const res = await fetch('/api/dashboard')
      const json = await res.json()
      setData(json)
    } catch (error) {
      console.error('Error fetching dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [refreshTrigger])

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-20 bg-gray-100 animate-pulse rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!data || data.totals.count === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Wallet className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Geen data beschikbaar
          </h3>
          <p className="text-gray-500">
            Upload eerst een bankafschrift om je dashboard te zien
          </p>
        </CardContent>
      </Card>
    )
  }

  const monthNames: { [key: string]: string } = {
    '01': 'Jan', '02': 'Feb', '03': 'Mrt', '04': 'Apr',
    '05': 'Mei', '06': 'Jun', '07': 'Jul', '08': 'Aug',
    '09': 'Sep', '10': 'Okt', '11': 'Nov', '12': 'Dec'
  }

  const monthlyChartData = data.byMonth.map((m) => ({
    name: `${monthNames[m.month.split('-')[1]]} ${m.month.split('-')[0].slice(2)}`,
    Inkomsten: m.income,
    Uitgaven: m.expenses,
  }))

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Totaal Inkomsten</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(data.totals.income)}
                </p>
              </div>
              <ArrowUpCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Totaal Uitgaven</p>
                <p className="text-2xl font-bold text-red-600">
                  {formatCurrency(data.totals.expenses)}
                </p>
              </div>
              <ArrowDownCircle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Balans</p>
                <p className={`text-2xl font-bold ${data.totals.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(data.totals.balance)}
                </p>
              </div>
              {data.totals.balance >= 0 ? (
                <TrendingUp className="h-8 w-8 text-green-500" />
              ) : (
                <TrendingDown className="h-8 w-8 text-red-500" />
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Transacties</p>
                <p className="text-2xl font-bold text-gray-900">
                  {data.totals.count}
                </p>
              </div>
              <Wallet className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Maandelijks Overzicht</CardTitle>
            <CardDescription>Inkomsten vs uitgaven per maand</CardDescription>
          </CardHeader>
          <CardContent>
            {monthlyChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis tickFormatter={(v) => `€${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                    labelStyle={{ color: '#374151' }}
                  />
                  <Legend />
                  <Bar dataKey="Inkomsten" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Uitgaven" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center py-12 text-gray-500">
                Niet genoeg data voor grafiek
              </p>
            )}
          </CardContent>
        </Card>

        {/* Expenses by Category */}
        <Card>
          <CardHeader>
            <CardTitle>Uitgaven per Categorie</CardTitle>
            <CardDescription>Verdeling van je uitgaven</CardDescription>
          </CardHeader>
          <CardContent>
            {data.byCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={data.byCategory}
                    dataKey="total"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) =>
                      `${name} (${((percent || 0) * 100).toFixed(0)}%)`
                    }
                    labelLine={false}
                  >
                    {data.byCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.categoryColor} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center py-12 text-gray-500">
                Geen uitgaven om weer te geven
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown & Top Expenses */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Uitgaven per Categorie</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.byCategory.slice(0, 8).map((cat, idx) => {
                const percentage = (cat.total / data.totals.expenses) * 100
                return (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: cat.categoryColor }}
                        />
                        <span className="text-sm font-medium">{cat.categoryName}</span>
                      </div>
                      <span className="text-sm text-gray-500">
                        {formatCurrency(cat.total)}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: cat.categoryColor,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Top Expenses */}
        <Card>
          <CardHeader>
            <CardTitle>Grootste Uitgaven</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.topExpenses.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{tx.description}</p>
                    <p className="text-xs text-gray-500">
                      {formatDate(tx.date)}
                      {tx.categoryName && (
                        <span
                          className="ml-2 inline-block px-1.5 py-0.5 rounded text-xs"
                          style={{
                            backgroundColor: tx.categoryColor + '20',
                            color: tx.categoryColor || undefined,
                          }}
                        >
                          {tx.categoryName}
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-red-600 ml-4">
                    {formatCurrency(tx.amount)}
                  </span>
                </div>
              ))}
              {data.topExpenses.length === 0 && (
                <p className="text-center py-4 text-gray-500">
                  Geen uitgaven gevonden
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recente Transacties</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-2 border-b last:border-0"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{tx.description}</p>
                  <p className="text-xs text-gray-500">
                    {formatDate(tx.date)}
                    {tx.categoryName && (
                      <span
                        className="ml-2 inline-block px-1.5 py-0.5 rounded text-xs"
                        style={{
                          backgroundColor: tx.categoryColor + '20',
                          color: tx.categoryColor || undefined,
                        }}
                      >
                        {tx.categoryName}
                      </span>
                    )}
                  </p>
                </div>
                <span
                  className={`text-sm font-medium ml-4 ${
                    tx.amount >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {formatCurrency(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
