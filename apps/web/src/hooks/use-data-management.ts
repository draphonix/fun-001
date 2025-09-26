"use client"

import { useState, useCallback, useEffect } from 'react'

export interface DataItem {
  id: string
  name: string
  type: string
  size: string
  uploadDate: string
  status: "uploaded" | "processing" | "error"
  description?: string
  tags?: string[]
}

export function useDataManagement() {
  const [dataItems, setDataItems] = useState<DataItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('/api/documents')
      
      if (!response.ok) {
        throw new Error('Failed to fetch documents')
      }
      
      const data = await response.json()
      setDataItems(data.documents || [])
    } catch (err) {
      console.error('Error fetching documents:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const addDataItem = useCallback(async (file: File, documentId?: string) => {
    try {
      if (!documentId) {
        const newItem: DataItem = {
          id: Date.now().toString(),
          name: file.name,
          type: file.type.split('/')[1].toUpperCase() || 'Unknown',
          size: formatFileSize(file.size),
          uploadDate: new Date().toISOString().split('T')[0],
          status: "processing",
          description: `Uploaded file: ${file.name}`,
          tags: [file.type.split('/')[1] || 'unknown']
        }
        
        setDataItems(prev => [newItem, ...prev])
        return newItem
      }
      
      await fetchDocuments()
    } catch (err) {
      console.error('Error adding document:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [fetchDocuments])

  const deleteDataItem = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
      })
      
      if (!response.ok) {
        throw new Error('Failed to delete document')
      }
      
      setDataItems(prev => prev.filter(item => item.id !== id))
    } catch (err) {
      console.error('Error deleting document:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  const updateDataItem = useCallback((id: string, updates: Partial<DataItem>) => {
    setDataItems(prev => 
      prev.map(item => 
        item.id === id ? { ...item, ...updates } : item
      )
    )
  }, [])

  const getDataItem = useCallback((id: string) => {
    return dataItems.find(item => item.id === id)
  }, [dataItems])

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  useEffect(() => {
    fetchDocuments()
  }, [fetchDocuments])

  return {
    dataItems,
    loading,
    error,
    addDataItem,
    deleteDataItem,
    updateDataItem,
    getDataItem,
    formatFileSize,
    refreshDocuments: fetchDocuments
  }
}