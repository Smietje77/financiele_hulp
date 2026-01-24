'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, X, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface Category {
  id: number
  name: string
  color: string
  keywords: string[]
}

interface CategoryManagerProps {
  onCategoryChange?: () => void
}

const COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
  '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#ec4899', '#f43f5e', '#6b7280'
]

export function CategoryManager({ onCategoryChange }: CategoryManagerProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    color: '#6b7280',
    keywords: '',
  })

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories')
      const data = await res.json()
      setCategories(data)
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  const openCreateDialog = () => {
    setEditingCategory(null)
    setFormData({ name: '', color: '#6b7280', keywords: '' })
    setIsDialogOpen(true)
  }

  const openEditDialog = (category: Category) => {
    setEditingCategory(category)
    setFormData({
      name: category.name,
      color: category.color,
      keywords: category.keywords.join(', '),
    })
    setIsDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const keywords = formData.keywords
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean)

    try {
      if (editingCategory) {
        await fetch('/api/categories', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingCategory.id,
            name: formData.name,
            color: formData.color,
            keywords,
          }),
        })
      } else {
        await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            color: formData.color,
            keywords,
          }),
        })
      }

      setIsDialogOpen(false)
      fetchCategories()
      onCategoryChange?.()
    } catch (error) {
      console.error('Error saving category:', error)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Weet je zeker dat je deze categorie wilt verwijderen?')) {
      return
    }

    try {
      await fetch(`/api/categories?id=${id}`, { method: 'DELETE' })
      fetchCategories()
      onCategoryChange?.()
    } catch (error) {
      console.error('Error deleting category:', error)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Categorieën</CardTitle>
            <CardDescription>
              Beheer categorieën en automatische toewijzing met keywords
            </CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog}>
                <Plus className="h-4 w-4 mr-2" />
                Nieuwe categorie
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>
                    {editingCategory ? 'Categorie bewerken' : 'Nieuwe categorie'}
                  </DialogTitle>
                  <DialogDescription>
                    Voeg keywords toe om transacties automatisch te categoriseren
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Naam</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Bijv. Boodschappen"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Kleur</Label>
                    <div className="flex flex-wrap gap-2">
                      {COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={`w-8 h-8 rounded-full transition-all ${
                            formData.color === color
                              ? 'ring-2 ring-offset-2 ring-gray-400'
                              : ''
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => setFormData({ ...formData, color })}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="keywords">Keywords (komma-gescheiden)</Label>
                    <Input
                      id="keywords"
                      value={formData.keywords}
                      onChange={(e) =>
                        setFormData({ ...formData, keywords: e.target.value })
                      }
                      placeholder="albert heijn, jumbo, lidl"
                    />
                    <p className="text-xs text-gray-500">
                      Transacties die deze woorden bevatten worden automatisch
                      aan deze categorie toegewezen
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Annuleren
                  </Button>
                  <Button type="submit">
                    {editingCategory ? 'Opslaan' : 'Aanmaken'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {categories.map((category) => (
            <div
              key={category.id}
              className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                <div>
                  <p className="font-medium">{category.name}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {category.keywords.length > 0 ? (
                      category.keywords.slice(0, 5).map((kw, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {kw}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-gray-400">Geen keywords</span>
                    )}
                    {category.keywords.length > 5 && (
                      <Badge variant="secondary" className="text-xs">
                        +{category.keywords.length - 5} meer
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => openEditDialog(category)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(category.id)}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </div>
          ))}
          {categories.length === 0 && (
            <p className="text-center py-8 text-gray-500">
              Nog geen categorieën aangemaakt
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
