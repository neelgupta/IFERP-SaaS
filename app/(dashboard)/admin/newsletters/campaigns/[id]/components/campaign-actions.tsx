"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Download, RotateCcw, Copy, Eye, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CampaignActionsProps {
  campaignId: string
  campaignTitle: string
  stats: {
    total_sent: number
    total_opened: number
    total_clicked: number
  }
}

export function CampaignActions({ campaignId, campaignTitle, stats }: CampaignActionsProps) {
  const { toast } = useToast()
  const router = useRouter()
  const [isExporting, setIsExporting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleExportCSV = async () => {
    setIsExporting(true)
    try {
      const csvContent = [
        ["Campaign Report"],
        [`Campaign: ${campaignTitle}`],
        [`Generated: ${new Date().toLocaleString()}`],
        [],
        ["Metric", "Value"],
        ["Total Sent", stats.total_sent],
        ["Total Opened", stats.total_opened],
        ["Total Clicked", stats.total_clicked],
        ["Open Rate", `${((stats.total_opened / stats.total_sent) * 100).toFixed(2)}%`],
        ["Click Rate", `${((stats.total_clicked / stats.total_sent) * 100).toFixed(2)}%`],
      ]
        .map((row) => row.join(","))
        .join("\n")

      const blob = new Blob([csvContent], { type: "text/csv" })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${campaignTitle}-report-${new Date().getTime()}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      toast({ title: "Success", description: "Report exported as CSV" })
    } catch (error) {
      toast({ title: "Error", description: "Failed to export report", variant: "destructive" })
    } finally {
      setIsExporting(false)
    }
  }

  const handleResendToUnopens = () => {
    toast({ title: "Feature Coming Soon", description: "Resend to unopens functionality will be available soon" })
  }

  const handleClone = () => {
    toast({ title: "Feature Coming Soon", description: "Clone campaign functionality will be available soon" })
  }

  const handleViewEmail = () => {
    toast({ title: "Feature Coming Soon", description: "Email preview functionality will be available soon" })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">Campaign actions</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={handleExportCSV} disabled={isExporting}>
          <Download className="h-4 w-4 mr-2" />
          Export Report (CSV)
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={handleResendToUnopens}>
          <RotateCcw className="h-4 w-4 mr-2" />
          Resend to Unopens
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleClone}>
          <Copy className="h-4 w-4 mr-2" />
          Clone Campaign
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleViewEmail}>
          <Eye className="h-4 w-4 mr-2" />
          View Email Preview
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          disabled={isDeleting}
          onClick={async () => {
            const confirmed = window.confirm(
              `Are you sure you want to delete "${campaignTitle}"? This action cannot be undone.`
            )
            if (!confirmed) return

            setIsDeleting(true)
            try {
              const res = await fetch(`/api/admin/newsletter/campaigns/${campaignId}`, {
                method: "DELETE",
              })
              if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error || "Failed to delete campaign")
              }
              toast({ title: "Deleted", description: "Campaign has been deleted successfully" })
              router.push("/admin/newsletters/campaigns")
            } catch (error: unknown) {
              const message = error instanceof Error ? error.message : "Failed to delete campaign"
              toast({ title: "Error", description: message, variant: "destructive" })
            } finally {
              setIsDeleting(false)
            }
          }}
        >
          <Trash2 className="h-4 w-4 mr-2 text-red-600" />
          <span className="text-red-600">{isDeleting ? "Deleting..." : "Delete Campaign"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
