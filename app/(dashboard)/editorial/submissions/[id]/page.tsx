import { EditorialSubmissionDetail } from "@/components/editorial/editorial-submission-detail"

export default async function EditorialSubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <EditorialSubmissionDetail submissionId={id} />
}
