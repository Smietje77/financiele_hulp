'use client'

import { useState } from 'react'
import { LayoutDashboard, List, Tag, Upload } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FileUpload } from '@/components/file-upload'
import { TransactionList } from '@/components/transaction-list'
import { CategoryManager } from '@/components/category-manager'
import { Dashboard } from '@/components/dashboard'

export default function Home() {
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const handleDataChange = () => {
    setRefreshTrigger((prev) => prev + 1)
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Financiële Hulp
          </h1>
          <p className="mt-2 text-gray-600">
            Analyseer je ING bankafschriften - volledig lokaal en privé
          </p>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
            <TabsTrigger value="dashboard" className="gap-2">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="transactions" className="gap-2">
              <List className="h-4 w-4" />
              <span className="hidden sm:inline">Transacties</span>
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-2">
              <Tag className="h-4 w-4" />
              <span className="hidden sm:inline">Categorieën</span>
            </TabsTrigger>
            <TabsTrigger value="upload" className="gap-2">
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">Uploaden</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <Dashboard refreshTrigger={refreshTrigger} />
          </TabsContent>

          <TabsContent value="transactions">
            <TransactionList refreshTrigger={refreshTrigger} />
          </TabsContent>

          <TabsContent value="categories">
            <CategoryManager onCategoryChange={handleDataChange} />
          </TabsContent>

          <TabsContent value="upload">
            <div className="max-w-2xl">
              <FileUpload onUploadComplete={handleDataChange} />

              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h3 className="font-medium text-blue-900 mb-2">
                  Hoe exporteer je je ING bankafschrift?
                </h3>
                <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                  <li>Log in op Mijn ING</li>
                  <li>Ga naar &quot;Af- en bijschrijvingen&quot;</li>
                  <li>Klik op &quot;Downloaden&quot;</li>
                  <li>Kies &quot;Kommagescheiden (CSV)&quot; als formaat</li>
                  <li>Selecteer de gewenste periode</li>
                  <li>Download het bestand</li>
                </ol>
              </div>

              <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
                <h3 className="font-medium text-green-900 mb-2">
                  Privacy &amp; Veiligheid
                </h3>
                <p className="text-sm text-green-800">
                  Al je data blijft volledig lokaal op je eigen computer.
                  Er wordt niets naar externe servers verzonden.
                  De database wordt opgeslagen in de &quot;data&quot; map van deze applicatie.
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
