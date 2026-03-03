import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default async function PlagiarismReportPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-6">
        <Button variant="ghost" asChild>
          <Link href={`/admin/submissions/${id}`}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Submission
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Plagiarism Report</CardTitle>
          <CardDescription>Submission ID: {id}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Plagiarism report interface coming soon...</p>
        </CardContent>
      </Card>
    </div>
  )
}
