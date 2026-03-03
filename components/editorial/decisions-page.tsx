"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CheckCircle, XCircle, RefreshCw, FileText, Star, User } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Review {
  reviewer: string
  score: number
  recommendation: string
  comments: string
  submittedAt: string
}

interface PaperForDecision {
  id: string
  title: string
  authors: string[]
  conference: string
  track: string
  abstract: string
  reviews: Review[]
  avgScore: number
  submittedAt: string
}

const mockPapers: PaperForDecision[] = [
  {
    id: "2024-01-15-000002",
    title: "Blockchain-Based Academic Credential Verification System",
    authors: ["Prof. John Smith", "Dr. Emily Davis"],
    conference: "IEEE Blockchain 2024",
    track: "Distributed Systems",
    abstract: "We propose a decentralized system for verifying academic credentials using blockchain technology...",
    reviews: [
      {
        reviewer: "Dr. Alice Brown",
        score: 8,
        recommendation: "accept",
        comments: "Excellent work with strong methodology and clear presentation.",
        submittedAt: "2024-01-14",
      },
      {
        reviewer: "Dr. Bob Johnson",
        score: 9,
        recommendation: "accept",
        comments: "Novel contribution with practical implications.",
        submittedAt: "2024-01-15",
      },
      {
        reviewer: "Prof. Carol White",
        score: 7,
        recommendation: "minor_revision",
        comments: "Good paper but needs some clarification in the methodology section.",
        submittedAt: "2024-01-15",
      },
    ],
    avgScore: 8.0,
    submittedAt: "2024-01-10",
  },
  {
    id: "2024-01-15-000005",
    title: "Federated Learning for Privacy-Preserving Healthcare Analytics",
    authors: ["Dr. Lisa Park", "Prof. Michael Chen"],
    conference: "MICCAI 2024",
    track: "Healthcare AI",
    abstract:
      "A comprehensive study on implementing federated learning techniques to enable collaborative healthcare analytics...",
    reviews: [
      {
        reviewer: "Dr. Tom Anderson",
        score: 6,
        recommendation: "major_revision",
        comments: "Interesting concept but experimental validation is weak.",
        submittedAt: "2024-01-13",
      },
      {
        reviewer: "Prof. Sarah Miller",
        score: 5,
        recommendation: "reject",
        comments: "The paper lacks novelty and the comparison with existing methods is insufficient.",
        submittedAt: "2024-01-14",
      },
    ],
    avgScore: 5.5,
    submittedAt: "2024-01-08",
  },
]

export function DecisionsPage() {
  const [selectedPaper, setSelectedPaper] = useState<PaperForDecision | null>(null)
  const [decisionDialog, setDecisionDialog] = useState<{
    open: boolean
    type: "accept" | "reject" | "revision" | null
  }>({ open: false, type: null })
  const [decisionMessage, setDecisionMessage] = useState("")
  const { toast } = useToast()

  const handleDecision = () => {
    toast({
      title: "Decision Recorded",
      description: `Paper has been ${decisionDialog.type === "accept" ? "accepted" : decisionDialog.type === "reject" ? "rejected" : "sent for revision"}.`,
    })
    setDecisionDialog({ open: false, type: null })
    setSelectedPaper(null)
    setDecisionMessage("")
  }

  const getRecommendationBadge = (rec: string) => {
    switch (rec) {
      case "accept":
        return <Badge className="bg-green-100 text-green-700">Accept</Badge>
      case "minor_revision":
        return <Badge className="bg-blue-100 text-blue-700">Minor Revision</Badge>
      case "major_revision":
        return <Badge className="bg-amber-100 text-amber-700">Major Revision</Badge>
      case "reject":
        return <Badge className="bg-red-100 text-red-700">Reject</Badge>
      default:
        return <Badge variant="outline">{rec}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Paper Decisions</h1>
        <p className="text-muted-foreground">Review completed papers and make acceptance decisions</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Awaiting Decision</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockPapers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Decisions Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Acceptance Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">67%</div>
          </CardContent>
        </Card>
      </div>

      {/* Papers List */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Paper List */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Papers Ready for Decision</h2>
          {mockPapers.map((paper) => (
            <Card
              key={paper.id}
              className={`cursor-pointer transition-colors ${selectedPaper?.id === paper.id ? "border-primary" : ""}`}
              onClick={() => setSelectedPaper(paper)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-base">{paper.title}</CardTitle>
                    <CardDescription>{paper.authors.join(", ")}</CardDescription>
                  </div>
                  <Badge variant={paper.avgScore >= 7 ? "default" : "secondary"}>
                    Avg: {paper.avgScore.toFixed(1)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>{paper.conference}</span>
                  <span>|</span>
                  <span>{paper.reviews.length} reviews</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Paper Details */}
        <div>
          {selectedPaper ? (
            <Card>
              <CardHeader>
                <CardTitle>{selectedPaper.title}</CardTitle>
                <CardDescription>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    {selectedPaper.authors.join(", ")}
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-medium mb-2">Abstract</h4>
                  <p className="text-sm text-muted-foreground">{selectedPaper.abstract}</p>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Reviews ({selectedPaper.reviews.length})</h4>
                  <div className="space-y-4">
                    {selectedPaper.reviews.map((review, idx) => (
                      <div key={idx} className="p-4 rounded-lg border">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-medium">{review.reviewer}</p>
                            <p className="text-xs text-muted-foreground">Submitted {review.submittedAt}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                              <span className="font-medium">{review.score}/10</span>
                            </div>
                            {getRecommendationBadge(review.recommendation)}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{review.comments}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button className="flex-1" onClick={() => setDecisionDialog({ open: true, type: "accept" })}>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Accept
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 bg-transparent"
                    onClick={() => setDecisionDialog({ open: true, type: "revision" })}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Revision
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => setDecisionDialog({ open: true, type: "reject" })}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Select a paper to view details and make a decision</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Decision Dialog */}
      <Dialog open={decisionDialog.open} onOpenChange={(open) => setDecisionDialog({ ...decisionDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decisionDialog.type === "accept" && "Accept Paper"}
              {decisionDialog.type === "reject" && "Reject Paper"}
              {decisionDialog.type === "revision" && "Request Revision"}
            </DialogTitle>
            <DialogDescription>{selectedPaper?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Message to Authors</Label>
              <Textarea
                placeholder={
                  decisionDialog.type === "accept"
                    ? "Congratulations! Your paper has been accepted..."
                    : decisionDialog.type === "reject"
                      ? "Thank you for your submission. Unfortunately..."
                      : "Thank you for your submission. Please address the following..."
                }
                value={decisionMessage}
                onChange={(e) => setDecisionMessage(e.target.value)}
                rows={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDecisionDialog({ open: false, type: null })}>
              Cancel
            </Button>
            <Button onClick={handleDecision} variant={decisionDialog.type === "reject" ? "destructive" : "default"}>
              Confirm Decision
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
