import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default async function ReviewAssignmentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.role !== "REVIEWER") {
    redirect("/dashboard")
  }
  // </CHANGE>

  const assignmentId = (await params).id

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Review Assignment</CardTitle>
          <CardDescription>Assignment ID: {assignmentId}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Review form and submission details will be displayed here.</p>
        </CardContent>
      </Card>
    </div>
  )
}
