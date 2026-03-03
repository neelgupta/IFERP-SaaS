"use client"

import { useState, useCallback } from "react"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import type { SubmissionData, ExtractedPaperData } from "../submission-wizard"
import { Upload, FileText, Trash2, CheckCircle, Sparkles, Info } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface SubmissionFile {
  id?: string
  fileName: string
  fileUrl: string
  fileType: string
  fileSize: number
}

interface StepFilesProps {
  data: SubmissionData
  updateData: (updates: Partial<SubmissionData>) => void
  submissionId: string | null
  onExtractedData?: (data: ExtractedPaperData) => void
}

const fileTypes = [
  {
    type: "manuscript",
    label: "Manuscript",
    description: "Your main paper document (PDF or Word)",
    accept: ".pdf,.doc,.docx",
    required: true,
  },
]

export function StepFiles({ data, updateData, submissionId, onExtractedData }: StepFilesProps) {
  const { toast } = useToast()
  const [uploading, setUploading] = useState<string | null>(null)
  const [extracting, setExtracting] = useState(false)

  const handleFileUpload = useCallback(
    async (fileType: string, file: File) => {
      setUploading(fileType)

      try {
        const formData = new FormData()
        formData.append("file", file)
        formData.append("fileType", fileType)
        if (submissionId) {
          formData.append("submissionId", submissionId)
        }

        const response = await fetch("/api/submissions/upload", {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.message || "Upload failed")
        }

        const result = await response.json()

        // Remove existing file of same type and add new one
        const newFiles = data.files.filter((f) => f.fileType !== fileType)
        newFiles.push({
          fileName: file.name,
          fileUrl: result.url,
          fileType,
          fileSize: file.size,
        })

        updateData({ files: newFiles })

        toast({
          title: "File uploaded",
          description: `${file.name} has been uploaded successfully.`,
        })

        // Auto-extract if Smart Submission is enabled and it's a manuscript PDF
        if (
          data.smartSubmission &&
          fileType === "manuscript" &&
          file.name.toLowerCase().endsWith(".pdf") &&
          onExtractedData
        ) {
          setExtracting(true)
          try {
            const extractResponse = await fetch("/api/submissions/extract-paper", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ fileUrl: result.url }),
            })

            if (extractResponse.ok) {
              const extractedResult = await extractResponse.json()
              onExtractedData(extractedResult)
              toast({
                title: "Smart Submission",
                description: "Paper details extracted automatically. Review in the next steps.",
              })
            }
          } catch {
            // Silently fail extraction - user can manually extract later
          } finally {
            setExtracting(false)
          }
        }
      } catch (error) {
        toast({
          title: "Upload failed",
          description: error instanceof Error ? error.message : "Failed to upload file",
          variant: "destructive",
        })
      } finally {
        setUploading(null)
      }
    },
    [data.files, submissionId, toast, updateData],
  )

  const removeFile = (fileType: string) => {
    updateData({ files: data.files.filter((f) => f.fileType !== fileType) })
  }

  const getFileForType = (type: string) => data.files.find((f) => f.fileType === type)

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleExtractDetails = useCallback(async () => {
    const manuscriptFile = data.files.find((f) => f.fileType === "manuscript")
    if (!manuscriptFile) {
      toast({
        title: "No manuscript found",
        description: "Please upload your manuscript first to extract details.",
        variant: "destructive",
      })
      return
    }

    // Only allow extraction from PDF files
    if (!manuscriptFile.fileName.toLowerCase().endsWith(".pdf")) {
      toast({
        title: "PDF required",
        description: "Paper details can only be extracted from PDF files.",
        variant: "destructive",
      })
      return
    }

    setExtracting(true)
    try {
      const response = await fetch("/api/submissions/extract-paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileUrl: manuscriptFile.fileUrl }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Extraction failed")
      }

      const result = await response.json()
      
      if (onExtractedData) {
        onExtractedData(result)
      }

      toast({
        title: "Details extracted successfully",
        description: "Paper title, abstract, keywords, and authors have been extracted. Please review in the previous steps.",
      })
    } catch (error) {
      toast({
        title: "Extraction failed",
        description: error instanceof Error ? error.message : "Failed to extract paper details",
        variant: "destructive",
      })
    } finally {
      setExtracting(false)
    }
  }, [data.files, onExtractedData, toast])

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Upload Files</h3>
        <p className="text-sm text-muted-foreground">Upload your manuscript document.</p>
      </div>

      {/* Smart Submission Toggle */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="smart-submission" className="text-base font-medium cursor-pointer">
                    Smart Submission
                  </Label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p>
                          When enabled, we automatically extract paper details (title, abstract, keywords, and author information) from your uploaded PDF using advanced parsing technology. This saves time and reduces manual entry errors.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <p className="text-sm text-muted-foreground">
                  Auto-extract title, abstract, keywords, and authors from your PDF
                </p>
              </div>
            </div>
            <Switch
              id="smart-submission"
              checked={data.smartSubmission}
              onCheckedChange={(checked) => updateData({ smartSubmission: checked })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {fileTypes.map((fileTypeConfig) => {
          const existingFile = getFileForType(fileTypeConfig.type)
          const isUploading = uploading === fileTypeConfig.type

          return (
            <Card key={fileTypeConfig.type}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <Label className="text-base">
                      {fileTypeConfig.label}
                      {fileTypeConfig.required && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <p className="text-sm text-muted-foreground">{fileTypeConfig.description}</p>
                  </div>
                  {existingFile && <CheckCircle className="h-5 w-5 text-green-500" />}
                </div>

                {existingFile ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                      <FileText className="h-10 w-10 text-primary" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{existingFile.fileName}</p>
                        <p className="text-sm text-muted-foreground">{formatFileSize(existingFile.fileSize)}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeFile(fileTypeConfig.type)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    {/* Show extract button only for manuscript PDF files */}
                    {fileTypeConfig.type === "manuscript" && existingFile.fileName.toLowerCase().endsWith(".pdf") && onExtractedData && (
                      <Button
                        variant="outline"
                        className="w-full bg-transparent"
                        onClick={handleExtractDetails}
                        disabled={extracting}
                      >
                        {extracting ? (
                          <>
                            <LoadingSpinner size="sm" className="mr-2" />
                            Extracting paper details...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-2" />
                            Extract Paper Details (Title, Abstract, Authors)
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                ) : (
                  <label
                    className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                      isUploading ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary"
                    }`}
                  >
                    <input
                      type="file"
                      className="sr-only"
                      accept={fileTypeConfig.accept}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          handleFileUpload(fileTypeConfig.type, file)
                        }
                      }}
                      disabled={isUploading}
                    />
                    {isUploading ? (
                      <>
                        <LoadingSpinner size="lg" className="mb-4" />
                        <p className="text-sm font-medium">Uploading...</p>
                      </>
                    ) : (
                      <>
                        <Upload className="h-10 w-10 text-muted-foreground mb-4" />
                        <p className="text-sm font-medium">Click to upload or drag and drop</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {fileTypeConfig.accept.replace(/\./g, "").toUpperCase()} (Max 50MB)
                        </p>
                      </>
                    )}
                  </label>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="bg-muted/50 rounded-lg p-4">
        <h4 className="font-medium mb-2">File Guidelines</h4>
        <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
          <li>Manuscript must be in PDF or Word format</li>
          <li>Maximum file size: 50MB per file</li>
          <li>Ensure your paper is properly formatted</li>
          <li>Remove any identifying information for blind review</li>
        </ul>
      </div>
    </div>
  )
}
