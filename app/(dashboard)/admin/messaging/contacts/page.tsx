import { Suspense } from "react"
import { ContactsClient } from "./contacts-client"

export default function ContactsPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading contacts...</div>}>
      <ContactsClient />
    </Suspense>
  )
}
