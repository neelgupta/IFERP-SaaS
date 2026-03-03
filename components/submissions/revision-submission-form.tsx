"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { AlertTriangle, CheckCircle2, Clock, FileText, History, Send, Upload, X, Download, Eye } from "lucide-react"
import { formatDateFull, formatDate, differenceInDays, differenceInHours } from "@/lib/date-utils"

interface RevisionRound {
  roundNumber: number
  requestedAt: string
  requestedBy: string
  comments: string
  attachments: Array<{
    name: string
    url: string
    size: string
  }>
  checklist?: string[]
  deadline: string
  submittedAt?: string
  authorResponse?: string
  status: "pending" | "submitted" | "reviewed"
}

interface RevisionSubmissionFormProps {
  submissionId: string
  submissionTitle: string
  currentRound: RevisionRound
  previousRounds: RevisionRound[]
  onSubmitRevision: (data: {
    response: string
    revisedFile: File
    checklist: string[]
  }) => Promise<void>
}

const checklistLabels: Record<string, string> = {
  methodology: "Address methodology concerns",
  literature: "Expand literature review",
  results: "Clarify results presentation",
  discussion: "Strengthen discussion section",
  formatting: "Fix formatting issues",
  references: "Update references",
  language: "Improve language/grammar",
  figures: "Revise figures/tables",
}

export function RevisionSubmissionForm({
  submissionId,
  submissionTitle,
  currentRound,
  previousRounds = [],
  onSubmitRevision,
}: RevisionSubmissionFormProps) {
  const [response, setResponse] = useState("")
  const [revisedFile, setRevisedFile] = useState<File | null>(null)
  const [completedItems, setCompletedItems] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const deadline = new Date(currentRound.deadline)
  const now = new Date()
  const daysRemaining = differenceInDays(deadline, now)
  const hoursRemaining = differenceInHours(deadline, now)
  const isOverdue = deadline < now
  const isUrgent = daysRemaining <= 2 && !isOverdue

  const handleSubmit = async () => {
    if (!response.trim() || !revisedFile) return

    setIsSubmitting(true)
    try {
      await onSubmitRevision({
        response,
        revisedFile,
        checklist: completedItems,
      })
    } catch (error) {
      console.error("Failed to submit revision:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const requiredChecklist = currentRound.checklist || []
  const checklistProgress =
    requiredChecklist.length > 0 ? (completedItems.length / requiredChecklist.length) * 100 : 100

  return (
    <div className="space-y-6">
      {/* Deadline Alert */}
      <Alert
        variant={isOverdue ? "destructive" : isUrgent ? "default" : "default"}
        className={isUrgent && !isOverdue ? "border-orange-500 bg-orange-50" : ""}
      >
        <Clock className="h-4 w-4" />
        <AlertTitle>
          {isOverdue ? "Revision Overdue" : isUrgent ? "Deadline Approaching" : "Revision Deadline"}
        </AlertTitle>
        <AlertDescription>
          {isOverdue ? (
            <span className="text-destructive font-medium">
              Your revision was due {formatDateFull(deadline)}. Please submit as soon as possible.
            </span>
          ) : (
            <>
              <span className={isUrgent ? "text-orange-700 font-medium" : ""}>
                {daysRemaining > 0
                  ? `${daysRemaining} day${daysRemaining !== 1 ? "s" : ""} remaining`
                  : `${hoursRemaining} hour${hoursRemaining !== 1 ? "s" : ""} remaining`}
              </span>{" "}
              until {formatDateFull(deadline)}
            </>
          )}
        </AlertDescription>
      </Alert>

      {/* Editorial Comments Card */}
      <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
            <AlertTriangle className="h-5 w-5" />
            Revision Required - Round {currentRound.roundNumber}
          </CardTitle>
          <CardDescription className="text-yellow-700 dark:text-yellow-300">
            Requested by {currentRound.requestedBy} on {formatDateFull(currentRound.requestedAt)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Editorial Comments */}
          <div className="space-y-2">
            <Label className="text-yellow-800 dark:text-yellow-200">Editorial Comments</Label>
            <div className="bg-white dark:bg-background rounded-lg p-4 border">
              <p className="text-sm whitespace-pre-wrap">{currentRound.comments}</p>
            </div>
          </div>

          {/* Attachments from Editorial */}
          {currentRound.attachments.length > 0 && (
            <div className="space-y-2">
              <Label className="text-yellow-800 dark:text-yellow-200">Reference Documents</Label>
              <div className="flex flex-wrap gap-2">
                {currentRound.attachments.map((att, i) => (
                  <a
                    key={i}
                    href={att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm bg-white dark:bg-background px-3 py-2 rounded border hover:bg-accent"
                  >
                    <Download className="h-4 w-4" />
                    {att.name}
                    <span className="text-xs text-muted-foreground">({att.size})</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Revision Checklist */}
          {requiredChecklist.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-yellow-800 dark:text-yellow-200">Required Changes Checklist</Label>
                <span className="text-sm text-muted-foreground">
                  {completedItems.length}/{requiredChecklist.length} completed
                </span>
              </div>
              <Progress value={checklistProgress} className="h-2" />
              <div className="bg-white dark:bg-background rounded-lg p-4 border space-y-2">
                {requiredChecklist.map((itemId) => (
                  <div key={itemId} className="flex items-center space-x-2">
                    <Checkbox
                      id={`check-${itemId}`}
                      checked={completedItems.includes(itemId)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setCompletedItems([...completedItems, itemId])
                        } else {
                          setCompletedItems(completedItems.filter((i) => i !== itemId))
                        }
                      }}
                    />
                    <Label
                      htmlFor={`check-${itemId}`}
                      className={`text-sm font-normal cursor-pointer ${
                        completedItems.includes(itemId) ? "line-through text-muted-foreground" : ""
                      }`}
                    >
                      {checklistLabels[itemId] || itemId}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revision Submission Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Submit Your Revision
          </CardTitle>
          <CardDescription>
            Upload your revised manuscript and provide a response to the editorial comments.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Response to Comments */}
          <div className="space-y-2">
            <Label htmlFor="author-response">
              Response to Editorial Comments <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="author-response"
              placeholder="Explain how you addressed each point raised by the editorial office..."
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              rows={6}
            />
            <p className="text-xs text-muted-foreground">
              Provide a point-by-point response to the editorial comments. Be specific about the changes made.
            </p>
          </div>

          {/* Revised Manuscript Upload */}
          <div className="space-y-2">
            <Label>
              Revised Manuscript <span className="text-destructive">*</span>
            </Label>
            <div className="border-2 border-dashed rounded-lg p-6">
              {revisedFile ? (
                <div className="flex items-center justify-between bg-muted p-3 rounded">
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-medium">{revisedFile.name}</p>
                      <p className="text-sm text-muted-foreground">{(revisedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setRevisedFile(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <Upload className="h-10 w-10 text-muted-foreground" />
                  <div className="text-center">
                    <p className="text-sm font-medium">Upload revised manuscript</p>
                    <p className="text-xs text-muted-foreground">PDF, DOC, or DOCX (max 20MB)</p>
                  </div>
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setRevisedFile(e.target.files[0])
                      }
                    }}
                    className="max-w-xs"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-3">
            <Button variant="outline">
              <Eye className="mr-2 h-4 w-4" />
              Preview Submission
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting || !response.trim() || !revisedFile}>
              {isSubmitting ? (
                "Submitting..."
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Submit Revision
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Previous Revision Rounds */}
      {previousRounds.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Revision History
            </CardTitle>
            <CardDescription>Previous revision rounds for this submission</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {previousRounds.map((round) => (
                <AccordionItem key={round.roundNumber} value={`round-${round.roundNumber}`}>
                  <AccordionTrigger>
                    <div className="flex items-center gap-3">
                      <span className="font-medium">Round {round.roundNumber}</span>
                      <Badge variant="secondary">
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                        Completed
                      </Badge>
                      <span className="text-sm text-muted-foreground">{formatDate(round.requestedAt)}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-2">
                      {/* Editorial Request */}
                      <div className="bg-muted/50 rounded-lg p-4">
                        <p className="text-sm font-medium mb-2">Editorial Request:</p>
                        <p className="text-sm whitespace-pre-wrap">{round.comments}</p>
                      </div>

                      {/* Author Response */}
                      {round.authorResponse && (
                        <div className="bg-green-50 dark:bg-green-950/20 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-medium text-green-800 dark:text-green-200">Your Response:</p>
                            <span className="text-xs text-green-600">
                              Submitted {round.submittedAt && formatDate(round.submittedAt)}
                            </span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{round.authorResponse}</p>
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
