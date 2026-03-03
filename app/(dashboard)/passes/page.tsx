"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { QrCode, Download, Send, Eye, Ticket } from "lucide-react"
import Link from "next/link"

interface Pass {
  id: string
  recipientName: string
  recipientEmail: string
  passType: string
  qrCode: string
  issuedAt: string
  isPaid: boolean
  conference: {
    name: string
    startDate: string
    venue: string
  }
  submission?: {
    title: string
  }
}

export default function PassesPage() {
  const [passes, setPasses] = useState<Pass[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchPasses()
  }, [])

  const fetchPasses = async () => {
    try {
      const response = await fetch("/api/passes")
      if (response.ok) {
        const data = await response.json()
        setPasses(data.passes || [])
      }
    } catch (error) {
      console.error("Failed to fetch passes:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const getPassTypeBadge = (type: string) => {
    switch (type) {
      case "author":
        return <Badge className="bg-blue-100 text-blue-800">Author</Badge>
      case "coauthor":
        return <Badge className="bg-purple-100 text-purple-800">Co-Author</Badge>
      case "attendee":
        return <Badge className="bg-green-100 text-green-800">Attendee</Badge>
      default:
        return <Badge variant="secondary">{type}</Badge>
    }
  }

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <h1 className="text-2xl font-bold mb-6">My Conference Passes</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-32 w-32 mx-auto" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (passes.length === 0) {
    return (
      <div className="container mx-auto py-8 px-4">
        <h1 className="text-2xl font-bold mb-6">My Conference Passes</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Ticket className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Passes Yet</h3>
            <p className="text-muted-foreground text-center max-w-md mb-4">
              Conference passes will be issued after your paper is accepted and payment is completed.
            </p>
            <Button asChild>
              <Link href="/submissions">View My Submissions</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">My Conference Passes</h1>
          <p className="text-muted-foreground">
            Download or share your conference passes
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {passes.map((pass) => (
          <Card key={pass.id} className="overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{pass.conference.name}</CardTitle>
                  <CardDescription>
                    {new Date(pass.conference.startDate).toLocaleDateString()}
                  </CardDescription>
                </div>
                {getPassTypeBadge(pass.passType)}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center mb-4">
                <div className="bg-white p-4 rounded-lg border mb-2">
                  <QrCode className="h-24 w-24 text-foreground" />
                </div>
                <p className="font-medium">{pass.recipientName}</p>
                <p className="text-sm text-muted-foreground">{pass.recipientEmail}</p>
              </div>

              {pass.submission && (
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  Paper: {pass.submission.title}
                </p>
              )}

              <div className="flex gap-2">
                <Button asChild variant="outline" size="sm" className="flex-1 bg-transparent">
                  <Link href={`/passes/${pass.id}`}>
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Link>
                </Button>
                <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                  <Download className="h-4 w-4 mr-1" />
                  Download
                </Button>
                <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                  <Send className="h-4 w-4 mr-1" />
                  Share
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
