"use client"

import { useState, useCallback } from 'react'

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
  const [dataItems, setDataItems] = useState<DataItem[]>([
    {
      id: "1",
      name: "sales_data.csv",
      type: "CSV",
      size: "2.4 MB",
      uploadDate: "2024-01-15",
      status: "uploaded",
      description: "Monthly sales data for Q4 2023",
      tags: ["sales", "csv", "2023"]
    },
    {
      id: "2", 
      name: "customer_records.xlsx",
      type: "Excel",
      size: "5.1 MB",
      uploadDate: "2024-01-14",
      status: "uploaded",
      description: "Customer database with contact information",
      tags: ["customers", "excel", "database"]
    },
    {
      id: "3",
      name: "inventory.json",
      type: "JSON",
      size: "1.2 MB",
      uploadDate: "2024-01-13",
      status: "processing",
      description: "Current inventory levels and product information",
      tags: ["inventory", "json", "products"]
    }
  ])

  const addDataItem = useCallback((file: File) => {
    const newItem: DataItem = {
      id: Date.now().toString(),
      name: file.name,
      type: file.type.split('/')[1].toUpperCase() || 'Unknown',
      size: formatFileSize(file.size),
      uploadDate: new Date().toISOString().split('T')[0],
      status: "uploaded",
      description: `Uploaded file: ${file.name}`,
      tags: [file.type.split('/')[1] || 'unknown']
    }
    
    setDataItems(prev => [newItem, ...prev])
    return newItem
  }, [])

  const deleteDataItem = useCallback((id: string) => {
    setDataItems(prev => prev.filter(item => item.id !== id))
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

  return {
    dataItems,
    addDataItem,
    deleteDataItem,
    updateDataItem,
    getDataItem,
    formatFileSize
  }
}