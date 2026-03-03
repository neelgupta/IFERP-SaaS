import { redirect } from "next/navigation"

// Redirect to inbox by default
export default function MessagingPage() {
  redirect("/admin/messaging/inbox")
}
