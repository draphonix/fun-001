"use client"

import { useState, useCallback, useEffect } from 'react'
import { orpc } from "@/utils/orpc"
import { useQuery, useMutation } from '@tanstack/react-query'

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
  const [optimisticItems, setOptimisticItems] = useState<DataItem[]>([])

  const documentsQuery = useQuery((orpc as any).documents.list.queryOptions())
  
  const uploadMutation = useMutation(
    (orpc as any).documents.upload.mutationOptions({
      onSuccess: (data: any, variables: any) => {
        const typedData = data as { documentId: string; status: string }
        const newItem: DataItem = {
          id: typedData.documentId,
          name: variables.file.name,
          type: variables.file.type.split('/')[1].toUpperCase() || 'Unknown',
          size: formatFileSize(variables.file.size),
          uploadDate: new Date().toISOString().split('T')[0],
          status: "processing",
          description: `Uploaded file: ${variables.file.name}`,
          tags: [variables.file.type.split('/')[1] || 'unknown']
        }
        setOptimisticItems(prev => [newItem, ...prev])
      }
    })
  )

  const deleteMutation = useMutation(
    (orpc as any).documents.delete.mutationOptions({
      onSuccess: (_: any, variables: any) => {
        setOptimisticItems(prev => prev.filter(item => item.id !== variables.id))
      }
    })
  )

  const dataItems = (documentsQuery.data as any)?.documents || []
  const loading = documentsQuery.isLoading
  const error = documentsQuery.error?.message || null

  // uploadMutation and deleteMutation can be used directly with .mutate() method

  const updateDataItem = useCallback((id: string, updates: Partial<DataItem>) => {
    setOptimisticItems(prev => 
      prev.map(item => 
        item.id === id ? { ...item, ...updates } : item
      )
    )
  }, [])

  const getDataItem = useCallback((id: string) => {
    return dataItems.find((item: DataItem) => item.id === id)
  }, [dataItems])

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  const refreshDocuments = useCallback(() => {
    return documentsQuery.refetch()
  }, [documentsQuery])

  const isUploading = uploadMutation.isPending
  const isDeleting = deleteMutation.isPending

  return {
    dataItems: [...optimisticItems, ...dataItems],
    loading,
    error,
    uploadMutation,
    deleteMutation,
    updateDataItem,
    getDataItem,
    formatFileSize,
    refreshDocuments,
    isUploading,
    isDeleting
  }
}