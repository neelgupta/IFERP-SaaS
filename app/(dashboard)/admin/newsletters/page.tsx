import { redirect } from "next/navigation"

// Redirect to campaigns by default
export default function NewslettersPage() {
  redirect("/admin/newsletters/campaigns")
}
