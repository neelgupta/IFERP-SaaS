import type { Metadata } from "next"
import SessionsClientPage from "./client"

export const metadata: Metadata = {
  title: "Session Management",
  description: "Manage conference sessions and presentations",
}

export default function SessionsPage() {
  return <SessionsClientPage />
}
