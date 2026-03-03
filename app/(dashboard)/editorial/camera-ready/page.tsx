import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { CameraReadyManagement } from "@/components/editorial/camera-ready-management"

export default async function EditorialCameraReadyPage() {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (session.role !== "EDITORIAL") {
    redirect("/dashboard")
  }
  // </CHANGE>

  return <CameraReadyManagement />
}
