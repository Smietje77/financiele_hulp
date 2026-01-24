'use client'

import { useState, useCallback } from 'react'
import { Upload, FileText, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

interface UploadResult {
  success: boolean
  message: string
  imported?: number
  skipped?: number
  total?: number
  error?: string
}

interface FileUploadProps {
  onUploadComplete?: () => void
}

export function FileUpload({ onUploadComplete }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<UploadResult | null>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const uploadFile = async (file: File) => {
    setIsUploading(true)
    setProgress(20)
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      setProgress(50)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      setProgress(80)

      const data = await response.json()

      if (!response.ok) {
        setResult({ success: false, message: data.error || 'Upload mislukt' })
      } else {
        setResult({
          success: true,
          message: data.message,
          imported: data.imported,
          skipped: data.skipped,
          total: data.total,
        })
        onUploadComplete?.()
      }
    } catch (error) {
      setResult({ success: false, message: 'Er is een fout opgetreden' })
    } finally {
      setProgress(100)
      setIsUploading(false)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const file = e.dataTransfer.files[0]
    if (file) {
      uploadFile(file)
    }
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      uploadFile(file)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Bankafschrift Uploaden
        </CardTitle>
        <CardDescription>
          Upload een CSV of PDF bestand van je ING bankafschrift
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            'border-2 border-dashed rounded-lg p-8 text-center transition-colors',
            isDragging ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300',
            isUploading && 'pointer-events-none opacity-50'
          )}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-sm text-gray-600 mb-2">
            Sleep je bestand hierheen of
          </p>
          <label>
            <input
              type="file"
              accept=".csv,.pdf"
              onChange={handleFileSelect}
              className="hidden"
              disabled={isUploading}
            />
            <Button variant="outline" asChild disabled={isUploading}>
              <span className="cursor-pointer">Selecteer bestand</span>
            </Button>
          </label>
          <p className="text-xs text-gray-400 mt-2">
            Ondersteunde formaten: CSV, PDF
          </p>
        </div>

        {isUploading && (
          <div className="mt-4">
            <Progress value={progress} className="h-2" />
            <p className="text-sm text-gray-500 mt-2 text-center">
              Bestand verwerken...
            </p>
          </div>
        )}

        {result && (
          <div
            className={cn(
              'mt-4 p-4 rounded-lg flex items-start gap-3',
              result.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
            )}
          >
            {result.success ? (
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-medium">{result.message}</p>
              {result.success && result.imported !== undefined && (
                <p className="text-sm mt-1 opacity-80">
                  {result.imported} nieuwe transacties, {result.skipped} duplicaten overgeslagen
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
