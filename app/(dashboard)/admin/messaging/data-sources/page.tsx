"use client"

import type React from "react"

import { useState, useRef, useCallback } from "react"
import {
  Globe,
  Plus,
  RefreshCw,
  Trash2,
  Edit,
  Check,
  X,
  Clock,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Code,
  FileJson,
  Shield,
  BookOpen,
  Copy,
  CheckCircle2,
  Filter,
  Users,
  Settings2,
  Loader2,
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  Eraser,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DataSourceWizard, type DataSourceConfig } from "@/components/admin/data-source-wizard"
import type { DataSourceSegment } from "@/lib/data-sources/types"
import { useToast } from "@/hooks/use-toast"
import { Progress } from "@/components/ui/progress"
import useSWR from "swr"
import Papa from "papaparse"
import {
  AlertDialog, // Added import
  AlertDialogAction, // Added import
  AlertDialogCancel, // Added import
  AlertDialogContent, // Added import
  AlertDialogDescription, // Added import
  AlertDialogFooter, // Added import
  AlertDialogHeader, // Added import
  AlertDialogTitle, // Added import
} from "@/components/ui/alert-dialog"

interface DataSource {
  id: string
  name: string
  type: "REST_API"
  status: "CONNECTED" | "DISCONNECTED" | "ERROR"
  lastSync: string
  syncInterval: string
  recordsCount: number
  endpoint: string
  description?: string
  segments: DataSourceSegment[]
  fieldMappingsCount: number
  rawFieldMappings?: Record<string, string>
  rawAuthType?: string
  rawApiKey?: string
  rawHeaders?: Record<string, string>
  rawSyncInterval?: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json()).then((data) => data.sources || [])

export default function DataSourcesPage() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingSource, setEditingSource] = useState<DataSource | null>(null)
  const [isSyncing, setIsSyncing] = useState<string | null>(null)
  const [isDocsOpen, setIsDocsOpen] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [syncResult, setSyncResult] = useState<{ success: boolean; message: string } | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  const [isCSVDialogOpen, setIsCSVDialogOpen] = useState(false)
  const [csvImportSource, setCSVImportSource] = useState<DataSource | null>(null)
  const [csvFile, setCSVFile] = useState<File | null>(null)
  const [csvPreview, setCSVPreview] = useState<{ headers: string[]; rows: string[][] } | null>(null)
  const [isCSVImporting, setIsCSVImporting] = useState(false)
  const [csvImportProgress, setCSVImportProgress] = useState({
    processed: 0,
    total: 0,
    imported: 0,
    updated: 0,
    skipped: 0,
    errors: 0,
  })
  const [csvImportComplete, setCSVImportComplete] = useState(false)
  const [clearContactsSource, setClearContactsSource] = useState<{ id: string; name: string; recordsCount: number } | null>(null)
  const [deleteConfirmText, setDeleteConfirmText] = useState("")
  const [isClearing, setIsClearing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: dataSources = [], error, isLoading, mutate: fetchDataSources } = useSWR<DataSource[]>("/api/data-sources", fetcher)

  const handleSync = async (sourceId: string) => {
    setIsSyncing(sourceId)
    setSyncResult(null)

    try {
      const response = await fetch(`/api/data-sources/${sourceId}/sync`, {
        method: "POST",
      })

      const data = await response.json()

      if (response.ok && data.success) {
        fetchDataSources()
        setSyncResult({
          success: true,
          message: `Synced ${data.result?.recordsAdded || 0} new, ${data.result?.recordsUpdated || 0} updated contacts`,
        })
      } else {
        setSyncResult({
          success: false,
          message: data.error || "Sync failed",
        })
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Sync failed"
      console.error("Sync error:", error)
      setSyncResult({
        success: false,
        message: errorMessage,
      })
    } finally {
      setIsSyncing(null)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/data-sources?id=${id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        fetchDataSources() // Revalidate data
        toast({
          title: "Data source deleted",
          description: "The data source has been removed successfully.",
        })
      } else {
        const data = await response.json()
        toast({
          title: "Error",
          description: data.error || "Failed to delete data source",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Delete error:", error)
      toast({
        title: "Error",
        description: "Failed to delete data source",
        variant: "destructive",
      })
    }
  }

  const handleAddSource = async (config: DataSourceConfig) => {
    setIsSaving(true)
    try {
      const response = await fetch("/api/data-sources", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(config),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        fetchDataSources() // Revalidate data from API
        setIsAddDialogOpen(false)
        toast({
          title: "Data source created",
          description: `${config.name} has been connected successfully.`,
        })
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to create data source",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Create error:", error)
      toast({
        title: "Error",
        description: "Failed to create data source",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleEdit = (source: DataSource) => {
    setEditingSource(source)
    setIsEditDialogOpen(true)
  }

  const handleUpdateSource = async (config: DataSourceConfig) => {
    if (!editingSource) return

    setIsSaving(true)
    try {
      const response = await fetch("/api/data-sources", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...config,
          id: editingSource.id,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        fetchDataSources()
        setIsEditDialogOpen(false)
        setEditingSource(null)
        toast({
          title: "Data source updated",
          description: `${config.name} has been updated successfully.`,
        })
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to update data source",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Update error:", error)
      toast({
        title: "Error",
        description: "Failed to update data source",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const getEditConfig = (source: DataSource): DataSourceConfig & { id: string } => {
    // Convert field mappings object back to array format
    const fieldMappings = source.rawFieldMappings
      ? Object.entries(source.rawFieldMappings).map(([externalField, internalField], index) => ({
          id: `edit-${index}`,
          externalField,
          internalField: internalField as
            | "email"
            | "fullName"
            | "phone"
            | "department"
            | "country"
            | "city"
            | "contactType"
            | "yearsExperience"
            | "institution"
            | "tags",
          transformRule: (externalField.toLowerCase().includes("email") ? "lowercase" : "none") as
            | "none"
            | "lowercase"
            | "uppercase"
            | "trim"
            | "parseDate"
            | "splitComma",
        }))
      : []

    // Convert sync interval display back to value
    const syncIntervalMap: Record<string, string> = {
      "1 hour": "60",
      "15 minutes": "15",
      "6 hours": "360",
      Daily: "1440",
    }

    return {
      id: source.id,
      name: source.name,
      endpoint: source.endpoint,
      apiKey: source.rawApiKey || "",
      authType: source.rawAuthType || "api_key",
      headers: source.rawHeaders ? JSON.stringify(source.rawHeaders) : "",
      syncInterval: syncIntervalMap[source.syncInterval] || "60",
      fieldMappings:
        fieldMappings.length > 0
          ? fieldMappings
          : [{ id: "1", externalField: "email", internalField: "email", transformRule: "lowercase" }],
      segments: (source.segments || []).map((seg) => ({
        ...seg,
        conditions: seg.conditions || [],
      })),
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedCode(id)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  const CodeBlock = ({ code, id }: { code: string; id: string }) => (
    <div className="relative group">
      <pre className="bg-zinc-950 text-zinc-100 p-4 rounded-lg text-sm overflow-x-auto font-mono">
        <code>{code}</code>
      </pre>
      <Button
        size="sm"
        variant="ghost"
        className="absolute top-2 right-2 h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-800 hover:bg-zinc-700"
        onClick={() => copyToClipboard(code, id)}
      >
        {copiedCode === id ? (
          <CheckCircle2 className="h-4 w-4 text-green-400" />
        ) : (
          <Copy className="h-4 w-4 text-zinc-400" />
        )}
      </Button>
    </div>
  )

  const handleCSVUpload = (sourceId: string) => {
    const source = dataSources.find((s) => s.id === sourceId)
    if (source) {
      setCSVImportSource(source)
      setCSVFile(null)
      setCSVPreview(null)
      setCSVImportComplete(false) // Reset completion state
      setCSVImportProgress({ processed: 0, total: 0, imported: 0, updated: 0, skipped: 0, errors: 0 }) // Reset progress state
      setIsCSVDialogOpen(true)
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith(".csv")) {
      toast({
        title: "Invalid file type",
        description: "Please select a CSV file",
        variant: "destructive",
      })
      return
    }

    setCSVFile(file)

    // Parse first few rows for preview
    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      const lines = text.split("\n").filter((line) => line.trim())
      const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""))
      const rows = lines.slice(1, 6).map((line) => {
        // Handle CSV parsing with quoted fields
        const row: string[] = []
        let current = ""
        let inQuotes = false
        for (const char of line) {
          if (char === '"') {
            inQuotes = !inQuotes
          } else if (char === "," && !inQuotes) {
            row.push(current.trim())
            current = ""
          } else {
            current += char
          }
        }
        row.push(current.trim())
        return row
      })
      setCSVPreview({ headers, rows })
    }
    reader.readAsText(file.slice(0, 10000)) // Read first 10KB for preview
  }

  const handleCSVImport = async () => {
    if (!csvFile || !csvImportSource) return

    setIsCSVImporting(true) // Changed from setIsImporting
    setCSVImportComplete(false) // Reset completion state
    setCSVImportProgress({ processed: 0, total: 0, imported: 0, updated: 0, skipped: 0, errors: 0 }) // Reset progress state

    try {
      // Parse the entire CSV file client-side
      const parseResult = await new Promise<Papa.ParseResult<Record<string, string>>>((resolve, reject) => {
        Papa.parse<Record<string, string>>(csvFile, {
          header: true,
          skipEmptyLines: true,
          complete: resolve,
          error: reject,
        })
      })

      const allRows = parseResult.data
      const totalRows = allRows.length
      const CHUNK_SIZE = 1000 // Send 1000 records per batch

      let totalImported = 0
      let totalUpdated = 0
      let totalSkipped = 0
      let totalErrors = 0

      // Process in chunks
      for (let i = 0; i < totalRows; i += CHUNK_SIZE) {
        const chunk = allRows.slice(i, i + CHUNK_SIZE)
        const chunkNumber = Math.floor(i / CHUNK_SIZE) + 1
        const totalChunks = Math.ceil(totalRows / CHUNK_SIZE)

        // Send chunk to API
        const response = await fetch("/api/data-sources/import-csv", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            dataSourceId: csvImportSource.id,
            rows: chunk,
            chunkNumber,
            totalChunks,
            isLastChunk: i + CHUNK_SIZE >= totalRows,
          }),
        })

        const result = await response.json()

        if (!response.ok) {
          console.error("Chunk import error:", result.error)
          totalErrors += chunk.length
        } else {
          totalImported += result.imported || 0
          totalUpdated += result.updated || 0
          totalSkipped += result.skipped || 0
          totalErrors += result.errors || 0
        }

        // Update progress
        setCSVImportProgress({
          processed: i + chunk.length,
          total: totalRows,
          imported: totalImported,
          updated: totalUpdated,
          skipped: totalSkipped,
          errors: totalErrors,
        })
      }

      // Final result
      const totalProcessed = totalImported + totalUpdated
      if (totalErrors === 0 && totalSkipped === 0) {
        toast({
          title: "Import complete",
          description: `Added ${totalImported} new contacts, updated ${totalUpdated} existing contacts`,
        })
      } else if (totalErrors === 0) {
        toast({
          title: "Import complete",
          description: `Added ${totalImported} new, updated ${totalUpdated} existing, skipped ${totalSkipped} (missing email)`,
        })
      } else {
        toast({
          title: "Import completed with issues",
          description: `Added ${totalImported}, updated ${totalUpdated}, skipped ${totalSkipped}, errors ${totalErrors}`,
          variant: "destructive",
        })
      }
      fetchDataSources()
      setCSVImportComplete(true) // Set completion state
    } catch (error) {
      console.error("CSV import error:", error)
      toast({
        title: "Import failed",
        description: error instanceof Error ? error.message : "Failed to import CSV file",
        variant: "destructive",
      })
    } finally {
      setIsCSVImporting(false) // Changed from setIsImporting
    }
  }

  const handleClearContacts = async () => {
    if (!clearContactsSource) return

    setIsClearing(true)
    try {
      const response = await fetch(`/api/data-sources/${clearContactsSource.id}/clear-contacts`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Contacts cleared",
          description: data.message || `All contacts from ${clearContactsSource.name} have been deleted.`,
        })
        fetchDataSources() // Refresh the list
      } else {
        toast({
          variant: "destructive",
          title: "Failed to clear contacts",
          description: data.error || "An error occurred while clearing contacts.",
        })
      }
    } catch (error) {
      console.error("Clear contacts error:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to clear contacts. Please try again.",
      })
    } finally {
      setIsClearing(false)
      setClearContactsSource(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">External Data Sources</h1>
          <p className="text-muted-foreground">
            Connect to third-party REST APIs to import external contact and lead data
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add REST API
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Connect External REST API</DialogTitle>
              <DialogDescription>
                Import contact data from third-party CRMs, marketing platforms, or custom APIs with field mapping and
                segmentation.
              </DialogDescription>
            </DialogHeader>
            <DataSourceWizard
              onComplete={handleAddSource}
              onCancel={() => setIsAddDialogOpen(false)}
              isSaving={isSaving}
            />
          </DialogContent>
        </Dialog>

        <Dialog
          open={isEditDialogOpen}
          onOpenChange={(open) => {
            setIsEditDialogOpen(open)
            if (!open) setEditingSource(null)
          }}
        >
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Data Source</DialogTitle>
              <DialogDescription>Update the configuration for {editingSource?.name}</DialogDescription>
            </DialogHeader>
            {editingSource && (
              <DataSourceWizard
                onComplete={handleUpdateSource}
                onCancel={() => {
                  setIsEditDialogOpen(false)
                  setEditingSource(null)
                }}
                isSaving={isSaving}
                initialData={getEditConfig(editingSource)}
                mode="edit"
              />
            )}
          </DialogContent>
        </Dialog>
      </div>

      <Dialog open={isCSVDialogOpen} onOpenChange={setIsCSVDialogOpen}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Import CSV to {csvImportSource?.name}
            </DialogTitle>
            <DialogDescription>
              Upload a CSV file to import contacts. Duplicates will be skipped based on email or mobile number.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4 flex-1 overflow-y-auto">
            {/* File Upload */}
            <div
              className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileSelect}
                disabled={isCSVImporting}
              />
              {csvFile ? (
                <div className="flex items-center justify-center gap-2">
                  <FileSpreadsheet className="h-8 w-8 text-primary" />
                  <div className="text-left">
                    <p className="font-medium">{csvFile.name}</p>
                    <p className="text-sm text-muted-foreground">{(csvFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="font-medium">Click to upload CSV file</p>
                  <p className="text-sm text-muted-foreground">Max file size: 50MB</p>
                </>
              )}
            </div>

            {csvPreview && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Preview (first 5 rows):</p>
                <div className="border rounded-lg overflow-hidden">
                  <div className="overflow-x-auto max-h-48">
                    <table className="w-full text-xs min-w-max">
                      <thead className="bg-muted sticky top-0">
                        <tr>
                          {csvPreview.headers.map((header, i) => (
                            <th
                              key={i}
                              className="px-3 py-2 text-left font-medium whitespace-nowrap border-r last:border-r-0"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {csvPreview.rows.map((row, rowIndex) => (
                          <tr key={rowIndex} className="border-t hover:bg-muted/50">
                            {row.map((cell, cellIndex) => (
                              <td
                                key={cellIndex}
                                className="px-3 py-1.5 whitespace-nowrap border-r last:border-r-0 max-w-[200px] truncate"
                                title={cell}
                              >
                                {cell || <span className="text-muted-foreground">-</span>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                {/* CHANGE: Updated expected columns to list all 16 supported CSV columns */}
                <p className="text-xs text-muted-foreground">
                  Expected columns: first_name, last_name, user_id, mobile_no, country_code, email_id, department,
                  user_country, user_city, conference, conference_city, years_of_exp, paper_id, paper_title,
                  conference_name, user_type, plan_name
                </p>
              </div>
            )}

            {/* Import Progress */}
            {(isCSVImporting || csvImportComplete) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>{isCSVImporting ? "Importing contacts..." : "Import Complete"}</span>
                  <span>{Math.round((csvImportProgress.processed / csvImportProgress.total) * 100)}%</span>
                </div>
                <Progress
                  value={Math.round((csvImportProgress.processed / csvImportProgress.total) * 100)}
                  className="h-2"
                />
{csvImportProgress && (
  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
  <span>Total: {csvImportProgress.total.toLocaleString()}</span>
  <span className="text-green-600">New: {csvImportProgress.imported.toLocaleString()}</span>
  <span className="text-blue-600">Updated: {csvImportProgress.updated.toLocaleString()}</span>
  <span className="text-yellow-600">Skipped: {csvImportProgress.skipped.toLocaleString()}</span>
  <span className="text-red-600">Errors: {csvImportProgress.errors.toLocaleString()}</span>
  </div>
                )}
              </div>
            )}

            {/* Final Stats */}
            {csvImportComplete && csvImportProgress && (
              <div className="bg-muted/50 rounded-lg p-4">
                <h4 className="font-medium mb-2">Import Summary</h4>
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold">{csvImportProgress.total.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Total Records</p>
                  </div>
<div>
  <p className="text-2xl font-bold text-green-600">{csvImportProgress.imported.toLocaleString()}</p>
  <p className="text-xs text-muted-foreground">New</p>
  </div>
  <div>
  <p className="text-2xl font-bold text-blue-600">{csvImportProgress.updated.toLocaleString()}</p>
  <p className="text-xs text-muted-foreground">Updated</p>
  </div>
  <div>
                    <p className="text-2xl font-bold text-yellow-600">{csvImportProgress.skipped.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Skipped (Duplicates)</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-red-600">{csvImportProgress.errors.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Errors</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="border-t pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsCSVDialogOpen(false)
                if (csvImportComplete) {
                  fetchDataSources() // Refresh to show updated count
                }
              }}
              disabled={isCSVImporting}
            >
              {csvImportComplete ? "Close" : "Cancel"}
            </Button>
            {!csvImportComplete && !isCSVImporting && (
              <Button onClick={handleCSVImport} disabled={!csvFile || isCSVImporting}>
                {isCSVImporting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Start Import
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Updated AlertDialog with DELETE confirmation input */}
      <AlertDialog
        open={!!clearContactsSource}
        onOpenChange={(open) => {
          if (!open) {
            setClearContactsSource(null)
            setDeleteConfirmText("") // Reset confirmation text when closing
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Clear All Contacts?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p>
                  This will permanently delete{" "}
                  <strong className="text-foreground">
                    {clearContactsSource?.recordsCount?.toLocaleString() || 0} contacts
                  </strong>{" "}
                  imported from <strong className="text-foreground">{clearContactsSource?.name}</strong>. This action
                  cannot be undone.
                </p>
                <p className="text-muted-foreground">
                  You can re-import contacts using CSV upload or API sync after clearing.
                </p>
                <div className="pt-2">
                  <label htmlFor="delete-confirm" className="text-sm font-medium text-foreground">
                    Type <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-destructive">DELETE</span> to
                    confirm
                  </label>
                  <input
                    id="delete-confirm"
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="Type DELETE here"
                    className="mt-2 w-full px-3 py-2 border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-destructive focus:border-destructive"
                    autoComplete="off"
                    disabled={isClearing}
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isClearing} onClick={() => setDeleteConfirmText("")}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClearContacts}
              disabled={isClearing || deleteConfirmText.toUpperCase() !== "DELETE"}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
            >
              {isClearing ? "Clearing..." : "Clear All Contacts"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card className="border-blue-200 bg-blue-50/50">
        <CardContent className="flex items-start gap-3 py-4">
          <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-medium text-blue-900">About External Data Sources</p>
            <p className="text-blue-700 mt-1">
              This feature allows you to import contact data from external third-party systems like CRMs, marketing
              platforms, or custom APIs. Internal CMS data (authors, reviewers, submissions) is already available in the
              messaging system and does not require configuration here.
            </p>
          </div>
        </CardContent>
      </Card>

      <Collapsible open={isDocsOpen} onOpenChange={setIsDocsOpen}>
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BookOpen className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <CardTitle className="text-lg">Developer Documentation</CardTitle>
                    <CardDescription>
                      API requirements, response format, field mapping, and segmentation guide
                    </CardDescription>
                  </div>
                </div>
                {isDocsOpen ? (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="pt-0">
              <Tabs defaultValue="requirements" className="w-full">
                <TabsList className="grid w-full grid-cols-6 mb-6">
                  <TabsTrigger value="requirements">Requirements</TabsTrigger>
                  <TabsTrigger value="response">Response Format</TabsTrigger>
                  <TabsTrigger value="fields">Field Mapping</TabsTrigger>
                  <TabsTrigger value="segmentation">Segmentation</TabsTrigger>
                  <TabsTrigger value="security">Data Security</TabsTrigger>
                  <TabsTrigger value="examples">Code Examples</TabsTrigger>
                </TabsList>

                {/* API Requirements Tab */}
                <TabsContent value="requirements" className="space-y-4">
                  <div className="grid gap-4">
                    <div className="flex items-start gap-3 p-4 rounded-lg border">
                      <Code className="h-5 w-5 text-primary mt-0.5" />
                      <div>
                        <h4 className="font-medium">Protocol & Method</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          HTTPS is required for all API connections. The system uses GET requests to fetch contact data.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-4 rounded-lg border">
                      <Shield className="h-5 w-5 text-primary mt-0.5" />
                      <div>
                        <h4 className="font-medium">Authentication</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          Supports API Key (header or query param), Bearer Token, and Basic Auth. Credentials are stored
                          encrypted.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-4 rounded-lg border">
                      <FileJson className="h-5 w-5 text-primary mt-0.5" />
                      <div>
                        <h4 className="font-medium">Response Format</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          Must return JSON. Content-Type header should be application/json.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-medium mb-2">Pagination Support</h4>
                    <p className="text-sm text-muted-foreground">
                      The system will append <code className="bg-muted px-1 py-0.5 rounded">?page=N&limit=100</code> to
                      your endpoint. Your API should support these query parameters for pagination.
                    </p>
                  </div>
                </TabsContent>

                {/* Response Format Tab */}
                <TabsContent value="response" className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Your API endpoint must return data in the following JSON structure:
                  </p>
                  <CodeBlock
                    id="response-format"
                    code={`{
  "data": [
    {
      "id": "contact-123",
      "email": "john.doe@company.com",
      "name": "John Doe",
      "phone": "+1 (555) 123-4567",
      "department": "Computer Science",
      "country": "India",
      "city": "Mumbai",
      "type": "professional",    // student | professional | institutional
      "experience": 8,          // years of experience (number)
      "organization": "IIT Bombay"
    },
    {
      "id": "user-002", 
      "email": "john.smith@mit.edu",
      "name": "John Smith",
      "department": "Electrical Engineering",
      "country": "USA",
      "city": "Boston",
      "type": "student",
      "experience": 2,
      "organization": "MIT"
    }
  ],
  "pagination": {
    "total": 1250,
    "page": 1,
    "per_page": 100,
    "has_more": true
  }
}`}
                  />
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-sm text-amber-800">
                      <strong>Note:</strong> The <code className="bg-amber-100 px-1 py-0.5 rounded text-xs">email</code>{" "}
                      field is required. All other fields are optional but enable powerful segmentation features.
                    </p>
                  </div>
                </TabsContent>

                {/* Field Mapping Tab - Updated */}
                <TabsContent value="fields" className="space-y-4">
                  <p className="text-sm text-muted-foreground mb-4">
                    The wizard allows you to map any external field to IFERP contact properties. Here are the supported
                    internal fields:
                  </p>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted">
                        <tr>
                          <th className="text-left p-3 font-medium">IFERP Field</th>
                          <th className="text-left p-3 font-medium">Common External Names</th>
                          <th className="text-left p-3 font-medium">Type</th>
                          <th className="text-left p-3 font-medium">Required</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        <tr>
                          <td className="p-3">Email</td>
                          <td className="p-3">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">email</code>{" "}
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">email_address</code>
                          </td>
                          <td className="p-3">string</td>
                          <td className="p-3">
                            <Badge variant="destructive" className="text-xs">
                              Required
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <td className="p-3">Full Name</td>
                          <td className="p-3">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">name</code>{" "}
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">full_name</code>
                          </td>
                          <td className="p-3">string</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">
                              Optional
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <td className="p-3">Department</td>
                          <td className="p-3">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">department</code>{" "}
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">dept</code>
                          </td>
                          <td className="p-3">string</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">
                              Optional
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <td className="p-3">Country</td>
                          <td className="p-3">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">country</code>{" "}
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">country_code</code>
                          </td>
                          <td className="p-3">string</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">
                              Optional
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <td className="p-3">City</td>
                          <td className="p-3">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">city</code>{" "}
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">location</code>
                          </td>
                          <td className="p-3">string</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">
                              Optional
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <td className="p-3">Contact Type</td>
                          <td className="p-3">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">type</code>{" "}
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">category</code>
                          </td>
                          <td className="p-3">string (student/professional/institutional)</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">
                              Optional
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <td className="p-3">Years of Experience</td>
                          <td className="p-3">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">experience</code>{" "}
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">exp_years</code>
                          </td>
                          <td className="p-3">number</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">
                              Optional
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <td className="p-3">Institution</td>
                          <td className="p-3">
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">organization</code>{" "}
                            <code className="bg-muted px-1.5 py-0.5 rounded text-xs">company</code>
                          </td>
                          <td className="p-3">string</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">
                              Optional
                            </Badge>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-medium text-blue-900 mb-2">Transform Rules</h4>
                    <p className="text-sm text-blue-800">
                      You can apply transformations to mapped fields: <strong>UPPERCASE</strong>,{" "}
                      <strong>lowercase</strong>, <strong>Title Case</strong>, or <strong>Trim whitespace</strong>.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="segmentation" className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">What is Segmentation?</h4>
                    <p className="text-sm text-muted-foreground">
                      Segmentation allows you to filter imported contacts into groups based on criteria like department,
                      country, contact type, or years of experience. These segments can then be targeted when sending
                      newsletters.
                    </p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Filter className="h-4 w-4" />
                          Segment Criteria
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm space-y-2">
                        <p>
                          <strong>Department:</strong> Computer Science, Engineering, Medicine, etc.
                        </p>
                        <p>
                          <strong>Country:</strong> India, USA, UK, Germany, etc.
                        </p>
                        <p>
                          <strong>City:</strong> Mumbai, New York, London, etc.
                        </p>
                        <p>
                          <strong>Contact Type:</strong> Student, Professional, Institutional, Faculty
                        </p>
                        <p>
                          <strong>Years of Experience:</strong> 0-5, 5-10, 10+, etc.
                        </p>
                        <p>
                          <strong>Institution:</strong> University names, company names
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Settings2 className="h-4 w-4" />
                          Operators
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm space-y-2">
                        <p>
                          <strong>equals / not equals:</strong> Exact match
                        </p>
                        <p>
                          <strong>contains / not contains:</strong> Partial match (text fields)
                        </p>
                        <p>
                          <strong>greater than / less than:</strong> Numeric comparison
                        </p>
                        <p>
                          <strong>is one of:</strong> Multiple values match
                        </p>
                        <p>
                          <strong>AND / OR:</strong> Combine multiple conditions
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-medium mb-3">Example Segments</h4>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Indian Academics</Badge>
                        <span className="text-muted-foreground">Country = India AND Contact Type = Professional</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">CS Students</Badge>
                        <span className="text-muted-foreground">
                          Department contains "Computer" AND Contact Type = Student
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Senior Researchers</Badge>
                        <span className="text-muted-foreground">Years of Experience &gt; 10</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">European Institutions</Badge>
                        <span className="text-muted-foreground">
                          Country is one of (UK, Germany, France) AND Contact Type = Institutional
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <h4 className="font-medium text-green-900 mb-2">Using Segments in Newsletters</h4>
                    <p className="text-sm text-green-800">
                      When creating a newsletter campaign, you'll see all configured segments from your data sources.
                      You can select one or more segments to target specific audiences, ensuring your message reaches
                      the right people.
                    </p>
                  </div>
                </TabsContent>

                {/* Data Security Tab */}
                <TabsContent value="security" className="space-y-4">
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg mb-4">
                    <div className="flex items-start gap-3">
                      <Shield className="h-5 w-5 text-green-600 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-green-900">Data Protection Policy</h4>
                        <p className="text-sm text-green-700 mt-1">
                          All imported contact data is encrypted at rest and masked by default in the UI.
                        </p>
                      </div>
                    </div>
                  </div>

                  <h4 className="font-medium">How Contact Data is Protected</h4>
                  <div className="grid gap-3 mt-3">
                    <div className="flex items-start gap-3 p-3 rounded-lg border">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                        1
                      </div>
                      <div>
                        <p className="font-medium text-sm">Encrypted Storage</p>
                        <p className="text-sm text-muted-foreground">
                          Email and phone data is encrypted using AES-256 before being stored in the database.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-lg border">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                        2
                      </div>
                      <div>
                        <p className="font-medium text-sm">Masked Display</p>
                        <p className="text-sm text-muted-foreground">
                          Contact data is displayed masked by default:{" "}
                          <code className="bg-muted px-1 py-0.5 rounded text-xs">j***.d**@c******.com</code>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-lg border">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                        3
                      </div>
                      <div>
                        <p className="font-medium text-sm">Reveal with Audit</p>
                        <p className="text-sm text-muted-foreground">
                          Only Org Admins can reveal full data. Every reveal action is logged in the audit trail.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-lg border">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                        4
                      </div>
                      <div>
                        <p className="font-medium text-sm">Segment-Based Access</p>
                        <p className="text-sm text-muted-foreground">
                          Segments allow targeting contacts without exposing individual contact details.
                        </p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Code Examples Tab */}
                <TabsContent value="examples" className="space-y-6">
                  <div>
                    <h4 className="font-medium mb-3">API Response with Segmentation Fields</h4>
                    <CodeBlock
                      id="full-example"
                      code={`// Your API should return contacts with segmentation-friendly fields
{
  "data": [
    {
      "id": "user-001",
      "email": "priya.sharma@iitd.ac.in",
      "name": "Dr. Priya Sharma",
      "department": "Computer Science",
      "country": "India",
      "city": "New Delhi",
      "type": "professional",    // student | professional | institutional
      "experience": 12,          // years of experience (number)
      "organization": "IIT Delhi"
    },
    {
      "id": "user-002", 
      "email": "john.smith@mit.edu",
      "name": "John Smith",
      "department": "Electrical Engineering",
      "country": "USA",
      "city": "Boston",
      "type": "student",
      "experience": 2,
      "organization": "MIT"
    }
  ],
  "pagination": {
    "total": 5000,
    "page": 1,
    "per_page": 100,
    "has_more": true
  }
}`}
                    />
                  </div>

                  <div>
                    <h4 className="font-medium mb-3">Minimal Node.js Implementation</h4>
                    <CodeBlock
                      id="nodejs-example"
                      code={`// Express.js endpoint with segmentation fields
app.get('/api/contacts', authenticate, async (req, res) => {
  const { page = 1, limit = 100 } = req.query;
  
  const contacts = await db.contacts.findMany({
    skip: (page - 1) * limit,
    take: limit,
    select: {
      id: true,
      email: true,
      name: true,
      department: true,
      country: true,
      city: true,
      type: true,           // Include contact type
      yearsExperience: true, // Include experience
      organization: true,
    }
  });
  
  res.json({
    data: contacts.map(c => ({
      ...c,
      experience: c.yearsExperience, // Map to expected field
    })),
    pagination: {
      total: await db.contacts.count(),
      page: Number(page),
      per_page: Number(limit),
      has_more: page * limit < total,
    },
  });
});`}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Data Sources List */}
      {isLoading ? (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center text-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Loading data sources...</p>
            </div>
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center text-center">
              <AlertCircle className="h-8 w-8 text-destructive mb-4" />
              <p className="text-muted-foreground">Failed to load data sources</p>
              <Button variant="outline" className="mt-4 bg-transparent" onClick={() => fetchDataSources()}>
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : dataSources.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center text-center">
              <Globe className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No External APIs Connected</h3>
              <p className="text-muted-foreground max-w-sm mb-4">
                Connect to third-party REST APIs to import additional contact data from external CRMs, marketing
                platforms, or custom systems.
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First API
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {dataSources.map((source) => (
            <Card key={source.id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-5 w-5" />
                    {source.name}
                  </CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    <span className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">REST API</span>
                    <span className="text-xs truncate max-w-[300px]">{source.endpoint}</span>
                  </CardDescription>
                </div>
                <Badge
                  variant={
                    source.status === "CONNECTED" ? "default" : source.status === "ERROR" ? "destructive" : "secondary"
                  }
                  className="flex items-center gap-1"
                >
                  {source.status === "CONNECTED" ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                  {source.status}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        Last sync: {source.lastSync}
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <RefreshCw className="h-4 w-4" />
                        Every: {source.syncInterval}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{source.recordsCount.toLocaleString()}</span>
                        <span className="text-muted-foreground">contacts</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Settings2 className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{source.fieldMappingsCount}</span>
                        <span className="text-muted-foreground">field mappings</span>
                      </div>
                      {source.segments.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Filter className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{source.segments.length}</span>
                          <span className="text-muted-foreground">segments</span>
                        </div>
                      )}
                    </div>
{source.segments && source.segments.length > 0 && (
  <div className="flex items-center gap-2 pt-2">
  {source.segments.slice(0, 3).map((segment) => (
                          <Badge key={segment.id} variant="outline" className="text-xs">
                            {segment.name}
                          </Badge>
                        ))}
                        {source.segments.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{source.segments.length - 3} more
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleCSVUpload(source.id)}>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload CSV
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSync(source.id)}
                      disabled={isSyncing === source.id}
                    >
                      <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing === source.id ? "animate-spin" : ""}`} />
                      {isSyncing === source.id ? "Syncing..." : "Sync Now"}
                    </Button>
                    {/* Updated to include recordsCount when setting clear source */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setClearContactsSource({ id: source.id, name: source.name, recordsCount: source.recordsCount })
                      }
                      className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                    >
                      <Eraser className="h-4 w-4 mr-2" />
                      Clear
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => handleEdit(source)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="text-destructive hover:text-destructive bg-transparent"
                      onClick={() => handleDelete(source.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {syncResult && (
                  <div className="mt-4">
                    <Badge variant={syncResult.success ? "default" : "destructive"} className="flex items-center gap-1">
                      {syncResult.success ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                      {syncResult.message}
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
