"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Progress } from "@/components/ui/progress"
import { Upload, FileText, Trash2, CheckCircle, AlertCircle, Clock, Download, Info, FileCheck } from "lucide-react"

interface CameraReadyFile {
  id: string
  fileName: string
  fileSize: number
  uploadedAt: string
  version: number
  status: "pending" | "approved" | "rejected"
  feedback?: string
}

interface CameraReadyUploadModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  submissionId: string
  paperTitle: string
  conferenceShortName: string
  deadline: string
  templateUrl?: string
}

const formatChecklist = [
  { id: "formatting", label: "Paper follows the conference template format" },
  { id: "page-limit", label: "Paper is within the allowed page limit" },
  { id: "references", label: "All references are properly formatted" },
  { id: "figures", label: "Figures and tables are high resolution and properly captioned" },
  { id: "reviewer-comments", label: "All reviewer comments have been addressed" },
  { id: "author-info", label: "Author information is correctly included (no longer anonymized)" },
  { id: "copyright", label: "Copyright/consent form has been completed" },
  { id: "proofread", label: "Paper has been thoroughly proofread" },
]

export function CameraReadyUploadModal({
  open,
  onOpenChange,
  submissionId,
  paperTitle,
  conferenceShortName,
  deadline,
  templateUrl,
}: CameraReadyUploadModalProps) {
  const { toast } = useToast()
  const [step, setStep] = useState<"checklist" | "upload" | "success">("checklist")
  const [checkedItems, setCheckedItems] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [notes, setNotes] = useState("")
  const [dragActive, setDragActive] = useState(false)

  // Demo: Previous submissions
  const [previousVersions] = useState<CameraReadyFile[]>([
    {
      id: "cr-1",
      fileName: "blockchain_supply_chain_v1.pdf",
      fileSize: 2.4 * 1024 * 1024,
      uploadedAt: "2024-02-01T10:30:00Z",
      version: 1,
      status: "rejected",
      feedback: "Please ensure figures are at least 300 DPI resolution",
    },
  ])

  const deadlineDate = new Date(deadline)
  const now = new Date()
  const isOverdue = now > deadlineDate
  const daysRemaining = Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

  const allChecked = checkedItems.length === formatChecklist.length

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setDragActive(false)

      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        const file = e.dataTransfer.files[0]
        if (file.type === "application/pdf") {
          setSelectedFile(file)
        } else {
          toast({
            title: "Invalid file type",
            description: "Please upload a PDF file",
            variant: "destructive",
          })
        }
      }
    },
    [toast],
  )

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.type === "application/pdf") {
        setSelectedFile(file)
      } else {
        toast({
          title: "Invalid file type",
          description: "Please upload a PDF file",
          variant: "destructive",
        })
      }
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setUploading(true)
    setUploadProgress(0)

    // Simulate upload progress
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval)
          return prev
        }
        return prev + Math.random() * 15
      })
    }, 200)

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000))

      clearInterval(interval)
      setUploadProgress(100)

      toast({
        title: "Camera-ready uploaded",
        description: "Your final paper has been submitted successfully.",
      })

      setStep("success")
    } catch (error) {
      clearInterval(interval)
      toast({
        title: "Upload failed",
        description: "Failed to upload camera-ready paper. Please try again.",
        variant: "destructive",
      })
    } finally {
      setUploading(false)
    }
  }

  const resetModal = () => {
    setStep("checklist")
    setCheckedItems([])
    setSelectedFile(null)
    setNotes("")
    setUploadProgress(0)
  }

  const handleClose = (open: boolean) => {
    if (!open) {
      resetModal()
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCheck className="h-5 w-5" />
            Upload Camera-Ready Paper
          </DialogTitle>
          <DialogDescription>Submit the final version of your paper for {conferenceShortName}</DialogDescription>
        </DialogHeader>

        {/* Deadline Banner */}
        <div
          className={`flex items-center gap-3 p-3 rounded-lg ${
            isOverdue
              ? "bg-red-50 border border-red-200"
              : daysRemaining <= 3
                ? "bg-orange-50 border border-orange-200"
                : "bg-blue-50 border border-blue-200"
          }`}
        >
          <Clock
            className={`h-5 w-5 ${
              isOverdue ? "text-red-600" : daysRemaining <= 3 ? "text-orange-600" : "text-blue-600"
            }`}
          />
          <div className="flex-1">
            <p
              className={`text-sm font-medium ${
                isOverdue ? "text-red-800" : daysRemaining <= 3 ? "text-orange-800" : "text-blue-800"
              }`}
            >
              {isOverdue
                ? "Deadline has passed"
                : daysRemaining === 0
                  ? "Deadline is today!"
                  : daysRemaining === 1
                    ? "1 day remaining"
                    : `${daysRemaining} days remaining`}
            </p>
            <p
              className={`text-xs ${
                isOverdue ? "text-red-600" : daysRemaining <= 3 ? "text-orange-600" : "text-blue-600"
              }`}
            >
              Deadline:{" "}
              {deadlineDate.toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          {isOverdue && <Badge variant="destructive">Overdue</Badge>}
        </div>

        {/* Paper Title */}
        <div className="bg-muted/50 rounded-lg p-3">
          <p className="text-xs text-muted-foreground mb-1">Paper</p>
          <p className="font-medium text-sm">{paperTitle}</p>
        </div>

        {/* Step Content */}
        {step === "checklist" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Formatting Checklist</h4>
              {templateUrl && (
                <Button variant="outline" size="sm" asChild>
                  <a href={templateUrl} target="_blank" rel="noopener noreferrer">
                    <Download className="h-4 w-4 mr-2" />
                    Download Template
                  </a>
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 space-y-3">
                {formatChecklist.map((item) => (
                  <div key={item.id} className="flex items-start gap-3">
                    <Checkbox
                      id={item.id}
                      checked={checkedItems.includes(item.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setCheckedItems([...checkedItems, item.id])
                        } else {
                          setCheckedItems(checkedItems.filter((i) => i !== item.id))
                        }
                      }}
                    />
                    <Label htmlFor={item.id} className="text-sm leading-relaxed cursor-pointer">
                      {item.label}
                    </Label>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
              <Info className="h-4 w-4 flex-shrink-0" />
              <p>Please confirm all items before proceeding to upload.</p>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button onClick={() => setStep("upload")} disabled={!allChecked}>
                Continue to Upload
                {!allChecked && (
                  <span className="ml-2 text-xs">
                    ({checkedItems.length}/{formatChecklist.length})
                  </span>
                )}
              </Button>
            </div>
          </div>
        )}

        {step === "upload" && (
          <div className="space-y-4">
            {/* Previous Versions */}
            {previousVersions.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Previous Submissions</h4>
                {previousVersions.map((file) => (
                  <Card key={file.id} className="border-muted">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <FileText className="h-8 w-8 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium truncate">{file.fileName}</p>
                            <Badge variant="outline" className="text-xs">
                              v{file.version}
                            </Badge>
                            <Badge variant={file.status === "approved" ? "default" : "destructive"} className="text-xs">
                              {file.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {formatFileSize(file.fileSize)} - Uploaded {new Date(file.uploadedAt).toLocaleDateString()}
                          </p>
                          {file.feedback && (
                            <p className="text-xs text-orange-600 mt-1 flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              {file.feedback}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Upload Area */}
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Upload New Version (v{previousVersions.length + 1})</h4>

              {selectedFile ? (
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                        <FileText className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{selectedFile.name}</p>
                        <p className="text-sm text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => setSelectedFile(null)} disabled={uploading}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>

                    {uploading && (
                      <div className="mt-4 space-y-2">
                        <Progress value={uploadProgress} className="h-2" />
                        <p className="text-xs text-center text-muted-foreground">
                          Uploading... {Math.round(uploadProgress)}%
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <label
                  className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                    dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary"
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <input type="file" className="sr-only" accept=".pdf" onChange={handleFileSelect} />
                  <Upload className="h-10 w-10 text-muted-foreground mb-4" />
                  <p className="text-sm font-medium">Click to upload or drag and drop</p>
                  <p className="text-xs text-muted-foreground mt-1">PDF only (Max 50MB)</p>
                </label>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes for Reviewers (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Describe changes made in this version..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            <div className="flex justify-between gap-2">
              <Button variant="outline" onClick={() => setStep("checklist")}>
                Back
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => handleClose(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpload} disabled={!selectedFile || uploading}>
                  {uploading ? "Uploading..." : "Submit Camera-Ready"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="text-center py-6 space-y-4">
            <div className="mx-auto h-16 w-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Camera-Ready Submitted!</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Your final paper (v{previousVersions.length + 1}) has been submitted successfully.
              </p>
            </div>

            <Card className="bg-muted/50 text-left">
              <CardContent className="p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">File</span>
                  <span className="font-medium">{selectedFile?.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Size</span>
                  <span>{selectedFile && formatFileSize(selectedFile.size)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Submitted</span>
                  <span>{new Date().toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant="outline">Pending Review</Badge>
                </div>
              </CardContent>
            </Card>

            <p className="text-xs text-muted-foreground">
              You will be notified once your camera-ready paper is reviewed.
            </p>

            <Button onClick={() => handleClose(false)} className="w-full">
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
