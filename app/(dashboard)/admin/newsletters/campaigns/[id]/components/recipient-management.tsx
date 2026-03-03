"use client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Download, CheckCircle2, AlertCircle, XCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface RecipientManagementProps {
  campaignId: string
  stats: {
    total_sent: number
    total_opened: number
    total_bounced: number
    total_unsubscribed: number
    total_spam_reports: number
  }
}

export function RecipientManagement({ campaignId, stats }: RecipientManagementProps) {
  const { toast } = useToast()
  const unopenedCount = stats.total_sent - stats.total_opened

  const handleExportList = (listType: "unopens" | "bounces" | "engaged" | "spam") => {
    toast({ title: "Export Started", description: `Exporting ${listType} list...` })
    // Implementation would fetch and download the specific list
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recipient Management</CardTitle>
        <CardDescription>Export subscriber lists for follow-up campaigns</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button
          variant="outline"
          className="w-full justify-start bg-transparent"
          onClick={() => handleExportList("unopens")}
        >
          <Download className="h-4 w-4 mr-2" />
          Export Unopens ({unopenedCount.toLocaleString()})
        </Button>

        <Button
          variant="outline"
          className="w-full justify-start bg-transparent"
          onClick={() => handleExportList("engaged")}
        >
          <CheckCircle2 className="h-4 w-4 mr-2 text-green-600" />
          Export Engaged Subscribers (Opened + Clicked)
        </Button>

        <Button
          variant="outline"
          className="w-full justify-start bg-transparent"
          onClick={() => handleExportList("bounces")}
        >
          <AlertCircle className="h-4 w-4 mr-2 text-orange-600" />
          Export Bounced Addresses ({stats.total_bounced.toLocaleString()})
        </Button>

        <Button
          variant="outline"
          className="w-full justify-start bg-transparent"
          onClick={() => handleExportList("spam")}
        >
          <XCircle className="h-4 w-4 mr-2 text-red-600" />
          Export Spam Complainers ({stats.total_spam_reports.toLocaleString()})
        </Button>
      </CardContent>
    </Card>
  )
}
