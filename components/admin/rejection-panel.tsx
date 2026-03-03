"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { AlertTriangle, XCircle } from "lucide-react"

interface RejectionPanelProps {
  submissionId: string
  submissionTitle: string
  onReject: (data: {
    reason: string
    category: string
    detailedComments: string
    allowResubmission: boolean
    notifyAuthor: boolean
  }) => Promise<void>
}

const rejectionCategories = [
  { id: "out_of_scope", label: "Out of Scope", description: "The paper does not fit the conference theme or track" },
  { id: "quality", label: "Quality Issues", description: "The paper does not meet the quality standards" },
  { id: "methodology", label: "Methodology Flaws", description: "Significant issues with research methodology" },
  { id: "novelty", label: "Lack of Novelty", description: "The contribution is not sufficiently novel" },
  { id: "presentation", label: "Poor Presentation", description: "The paper is not well-written or organized" },
  { id: "ethics", label: "Ethical Concerns", description: "Ethical issues with the research or data" },
  { id: "plagiarism", label: "Plagiarism Detected", description: "Significant overlap with existing work" },
  { id: "incomplete", label: "Incomplete Submission", description: "Missing required sections or information" },
]

const quickReasons = [
  "The paper does not sufficiently address the conference topics.",
  "The methodology lacks rigor and reproducibility.",
  "The literature review is incomplete and missing key references.",
  "The experimental results do not support the claims made.",
  "The contribution is incremental and lacks novelty.",
  "The paper requires significant language and presentation improvements.",
]

export function RejectionPanel({ submissionId, submissionTitle, onReject }: RejectionPanelProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [category, setCategory] = useState("")
  const [selectedQuickReason, setSelectedQuickReason] = useState("")
  const [detailedComments, setDetailedComments] = useState("")
  const [allowResubmission, setAllowResubmission] = useState(false)
  const [notifyAuthor, setNotifyAuthor] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [step, setStep] = useState(1)

  const handleSubmit = async () => {
    if (!category || !detailedComments.trim()) return

    setIsSubmitting(true)
    try {
      await onReject({
        reason: selectedQuickReason || detailedComments.substring(0, 100),
        category,
        detailedComments,
        allowResubmission,
        notifyAuthor,
      })
      setDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error("Failed to reject submission:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setCategory("")
    setSelectedQuickReason("")
    setDetailedComments("")
    setAllowResubmission(false)
    setNotifyAuthor(true)
    setStep(1)
  }

  const selectedCategoryInfo = rejectionCategories.find((c) => c.id === category)

  return (
    <Dialog
      open={dialogOpen}
      onOpenChange={(open) => {
        setDialogOpen(open)
        if (!open) resetForm()
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive">
          <XCircle className="mr-2 h-4 w-4" />
          Reject Submission
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <XCircle className="h-5 w-5" />
            Reject Submission
          </DialogTitle>
          <DialogDescription>
            Provide a clear reason for rejection. This will be communicated to the author.
          </DialogDescription>
        </DialogHeader>

        <Alert variant="destructive" className="my-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>This action cannot be undone</AlertTitle>
          <AlertDescription>
            Rejecting this submission will notify the author and close the review process.
          </AlertDescription>
        </Alert>

        <div className="space-y-6 py-4">
          {/* Step 1: Category Selection */}
          {step === 1 && (
            <div className="space-y-4">
              <Label className="text-base font-medium">
                Step 1: Select Rejection Category <span className="text-destructive">*</span>
              </Label>
              <RadioGroup value={category} onValueChange={setCategory}>
                <div className="grid gap-3">
                  {rejectionCategories.map((cat) => (
                    <div key={cat.id} className="flex items-start space-x-3">
                      <RadioGroupItem value={cat.id} id={cat.id} className="mt-1" />
                      <Label htmlFor={cat.id} className="flex flex-col cursor-pointer">
                        <span className="font-medium">{cat.label}</span>
                        <span className="text-sm text-muted-foreground">{cat.description}</span>
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>

              <div className="flex justify-end">
                <Button onClick={() => setStep(2)} disabled={!category}>
                  Continue
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Detailed Comments */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Step 2: Provide Detailed Feedback</Label>
                <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                  Back
                </Button>
              </div>

              {selectedCategoryInfo && (
                <div className="bg-muted p-3 rounded-lg">
                  <span className="font-medium">{selectedCategoryInfo.label}:</span>
                  <span className="text-muted-foreground ml-2">{selectedCategoryInfo.description}</span>
                </div>
              )}

              {/* Quick Reasons */}
              <div className="space-y-2">
                <Label>Quick Select (Optional)</Label>
                <div className="grid gap-2">
                  {quickReasons.map((reason, index) => (
                    <div
                      key={index}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedQuickReason === reason ? "border-primary bg-primary/5" : "hover:bg-muted"
                      }`}
                      onClick={() => {
                        setSelectedQuickReason(reason)
                        if (!detailedComments) {
                          setDetailedComments(reason)
                        }
                      }}
                    >
                      <p className="text-sm">{reason}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detailed Comments */}
              <div className="space-y-2">
                <Label htmlFor="detailed-comments">
                  Detailed Comments <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="detailed-comments"
                  placeholder="Provide specific feedback explaining why the paper is being rejected. Include constructive suggestions for improvement if applicable..."
                  value={detailedComments}
                  onChange={(e) => setDetailedComments(e.target.value)}
                  rows={6}
                />
                <p className="text-xs text-muted-foreground">
                  Be specific and constructive. Good rejection feedback helps authors improve their work.
                </p>
              </div>

              <div className="flex justify-end">
                <Button onClick={() => setStep(3)} disabled={!detailedComments.trim()}>
                  Continue
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Options & Confirm */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Step 3: Review & Confirm</Label>
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  Back
                </Button>
              </div>

              {/* Summary */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Rejection Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Category:</span>
                    <p className="font-medium">{selectedCategoryInfo?.label}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Comments Preview:</span>
                    <p className="mt-1 p-2 bg-muted rounded text-sm line-clamp-3">{detailedComments}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Options */}
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="allow-resubmission"
                    checked={allowResubmission}
                    onCheckedChange={(checked) => setAllowResubmission(checked as boolean)}
                  />
                  <Label htmlFor="allow-resubmission" className="flex flex-col cursor-pointer">
                    <span className="font-medium">Allow Resubmission</span>
                    <span className="text-sm text-muted-foreground">
                      Author can submit an improved version to a future conference
                    </span>
                  </Label>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="notify-author"
                    checked={notifyAuthor}
                    onCheckedChange={(checked) => setNotifyAuthor(checked as boolean)}
                  />
                  <Label htmlFor="notify-author" className="flex flex-col cursor-pointer">
                    <span className="font-medium">Send Email Notification</span>
                    <span className="text-sm text-muted-foreground">Notify the corresponding author via email</span>
                  </Label>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>
            Cancel
          </Button>
          {step === 3 && (
            <Button
              variant="destructive"
              onClick={handleSubmit}
              disabled={isSubmitting || !category || !detailedComments.trim()}
            >
              {isSubmitting ? (
                "Rejecting..."
              ) : (
                <>
                  <XCircle className="mr-2 h-4 w-4" />
                  Confirm Rejection
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
