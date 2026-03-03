import SubmissionDetailClient from "./submission-detail-client"
import NewSubmissionPage from "../new/page"

export default async function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  if (id === "new") {
    return <NewSubmissionPage />
  }

  return <SubmissionDetailClient paperId={id} />
}
