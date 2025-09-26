"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { FileText, Calendar, HardDrive, Tag } from "lucide-react"

interface DataItem {
  id: string
  name: string
  type: string
  size: string
  uploadDate: string
  status: "uploaded" | "processing" | "error"
}

interface DataDetailsModalProps {
  item: DataItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DataDetailsModal({ item, open, onOpenChange }: DataDetailsModalProps) {
  if (!item) return null

  const getStatusBadge = (status: DataItem["status"]) => {
    switch (status) {
      case "uploaded":
        return <Badge className="bg-green-100 text-green-800">Uploaded</Badge>
      case "processing":
        return <Badge className="bg-yellow-100 text-yellow-800">Processing</Badge>
      case "error":
        return <Badge className="bg-red-100 text-red-800">Error</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            File Details
          </DialogTitle>
          <DialogDescription>
            View detailed information about your uploaded file
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-medium text-muted-foreground">File Name</h4>
              <p className="text-lg font-semibold">{item.name}</p>
            </div>
            
            <Separator />
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Tag className="h-4 w-4" />
                  Type
                </div>
                <p className="font-medium">{item.type}</p>
              </div>
              
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <HardDrive className="h-4 w-4" />
                  Size
                </div>
                <p className="font-medium">{item.size}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  Upload Date
                </div>
                <p className="font-medium">{item.uploadDate}</p>
              </div>
              
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Tag className="h-4 w-4" />
                  Status
                </div>
                <div>{getStatusBadge(item.status)}</div>
              </div>
            </div>
          </div>
          
          <Separator />
          
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">Actions</h4>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1">
                Download
              </Button>
              <Button variant="outline" className="flex-1">
                Share
              </Button>
            </div>
          </div>
          
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">File Preview</h4>
            <div className="bg-muted/50 rounded-md p-4 text-center text-sm text-muted-foreground">
              Preview not available for this file type
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}