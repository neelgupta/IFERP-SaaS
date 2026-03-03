"use client"

import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatusBadge } from "@/components/ui/status-badge"
import { ExternalLink, CheckCircle } from "lucide-react"

interface CompletedReviewsProps {
  reviews: any[]
}

export function CompletedReviews({ reviews }: CompletedReviewsProps) {
  if (reviews.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Completed Reviews</h1>
          <p className="text-muted-foreground">Your review history</p>
        </div>

        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-medium">No completed reviews yet</h3>
            <p className="text-muted-foreground">Your completed reviews will appear here.</p>
            <Button className="mt-4" asChild>
              <Link href="/reviewer/assignments">View Assignments</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Completed Reviews</h1>
        <p className="text-muted-foreground">
          {reviews.length} review{reviews.length !== 1 ? "s" : ""} completed
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paper Title</TableHead>
                <TableHead>Conference</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Your Score</TableHead>
                <TableHead>Paper Status</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reviews.map((review) => (
                <TableRow key={review.id}>
                  <TableCell>
                    <p className="font-medium truncate max-w-md">{review.submission.title}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{review.submission.conference.shortName}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{review.submission.type.replace(/_/g, " ")}</Badge>
                  </TableCell>
                  <TableCell>
                    {review.submittedAt ? new Date(review.submittedAt).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{review.overallScore?.toFixed(1) || "N/A"}</span>
                    <span className="text-muted-foreground">/4</span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={review.submission.status} />
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/reviewer/assignments/${review.id}`}>
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
