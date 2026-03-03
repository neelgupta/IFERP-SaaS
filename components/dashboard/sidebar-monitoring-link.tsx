// This component adds the Monitoring link to the admin sidebar
// Import and add to adminLinks array in sidebar.tsx

import { Icons } from "@/components/icons"

export const monitoringLink = {
  href: "/admin/monitoring",
  label: "Monitoring",
  icon: Icons.activity,
}
