"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { XCircle, MessageSquare, RefreshCw, HelpCircle, ExternalLink } from "lucide-react"
import { formatDateFull } from "@/lib/date-utils"

interface RejectionDetails {
  category: string
  reason: string
  detailedComments: string
  rejectedBy: string
  rejectedAt: string
  allowResubmission: boolean
}

interface RejectionDetailsCardProps {
  rejection: RejectionDetails
  submissionTitle: string
}

const categoryLabels: Record<string, string> = {
  out_of_scope: "Out of Scope",
  quality: "Quality Issues",
  methodology: "Methodology Flaws",
  novelty: "Lack of Novelty",
  presentation: "Poor Presentation",
  ethics: "Ethical Concerns",
  plagiarism: "Plagiarism Detected",
  incomplete: "Incomplete Submission",
}

export function RejectionDetailsCard({ rejection, submissionTitle }: RejectionDetailsCardProps) {
  return (
    <Card className="border-red-200 bg-red-50 dark:bg-red-950/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-red-800 dark:text-red-200">
          <XCircle className="h-5 w-5" />
          Submission Rejected
        </CardTitle>
        <CardDescription className="text-red-700 dark:text-red-300">
          Decision made by {rejection.rejectedBy} on {formatDateFull(rejection.rejectedAt)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Rejection Category */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-red-700 dark:text-red-300">Reason:</span>
          <Badge variant="destructive">{categoryLabels[rejection.category] || rejection.category}</Badge>
        </div>

        {/* Detailed Feedback */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-red-800 dark:text-red-200">
            <MessageSquare className="h-4 w-4" />
            Editorial Feedback
          </div>
          <div className="bg-white dark:bg-background rounded-lg p-4 border border-red-200">
            <p className="text-sm whitespace-pre-wrap">{rejection.detailedComments}</p>
          </div>
        </div>

        {/* Resubmission Notice */}
        {rejection.allowResubmission && (
          <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950/20">
            <RefreshCw className="h-4 w-4 text-blue-600" />
            <AlertTitle className="text-blue-800 dark:text-blue-200">Resubmission Encouraged</AlertTitle>
            <AlertDescription className="text-blue-700 dark:text-blue-300">
              You are welcome to address the feedback and submit an improved version to a future conference.
            </AlertDescription>
          </Alert>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="outline" size="sm">
            <HelpCircle className="mr-2 h-4 w-4" />
            Contact Editorial Office
          </Button>
          <Button variant="outline" size="sm">
            <ExternalLink className="mr-2 h-4 w-4" />
            View Review Comments
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
