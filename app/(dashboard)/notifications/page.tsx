import type { Metadata } from "next"
import { NotificationsList } from "@/components/notifications/notifications-list"

export const metadata: Metadata = {
  title: "Notifications",
  description: "View your notifications",
}

const mockNotifications = [
  {
    id: "1",
    type: "SUBMISSION",
    title: "Paper Submitted Successfully",
    message: "Your paper 'Machine Learning Approaches for NLP' has been submitted to ICAI 2024.",
    link: "/submissions/sub-1",
    isRead: false,
    createdAt: new Date("2024-01-15T10:30:00"),
  },
  {
    id: "2",
    type: "REVIEW",
    title: "Review Completed",
    message: "A reviewer has completed their review for your paper 'Blockchain in Supply Chain'.",
    link: "/submissions/sub-2",
    isRead: false,
    createdAt: new Date("2024-01-14T15:45:00"),
  },
  {
    id: "3",
    type: "SUBMISSION",
    title: "Paper Accepted",
    message: "Congratulations! Your paper 'Autonomous Vehicle Navigation' has been accepted for publication.",
    link: "/submissions/sub-11",
    isRead: true,
    createdAt: new Date("2024-01-13T09:00:00"),
  },
  {
    id: "4",
    type: "DEADLINE",
    title: "Camera-Ready Deadline Approaching",
    message: "The camera-ready submission deadline for ICML 2025 is in 3 days.",
    link: "/calendar",
    isRead: true,
    createdAt: new Date("2024-01-12T08:00:00"),
  },
  {
    id: "5",
    type: "SYSTEM",
    title: "Profile Incomplete",
    message: "Complete your profile to improve visibility with reviewers.",
    link: "/profile",
    isRead: true,
    createdAt: new Date("2024-01-10T12:00:00"),
  },
  {
    id: "6",
    type: "PAYMENT",
    title: "Payment Received",
    message: "Your registration payment of $500 for ICML 2025 has been confirmed.",
    link: "/settings?tab=payments",
    isRead: true,
    createdAt: new Date("2024-01-08T14:20:00"),
  },
  {
    id: "7",
    type: "CERTIFICATE",
    title: "Certificate Available",
    message: "Your participation certificate for NeurIPS 2024 is now available for download.",
    link: "/certificates",
    isRead: true,
    createdAt: new Date("2024-01-05T10:00:00"),
  },
]

export default function NotificationsPage() {
  return (
    <div className="container py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <p className="text-muted-foreground">Stay updated on your submissions and activities</p>
      </div>
      <NotificationsList notifications={mockNotifications} />
    </div>
  )
}
