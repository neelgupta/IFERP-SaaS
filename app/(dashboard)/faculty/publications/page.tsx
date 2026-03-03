"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileText, Plus, ExternalLink, Download } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Publication {
  id: string
  title: string
  authors: string[]
  venue: string
  year: number
  type: "JOURNAL" | "CONFERENCE" | "WORKSHOP" | "PREPRINT"
  status: "PUBLISHED" | "ACCEPTED" | "UNDER_REVIEW" | "DRAFT"
  citations: number
  doi?: string
}

export default function PublicationsPage() {
  const { toast } = useToast()
  const [showAddDialog, setShowAddDialog] = useState(false)

  const [publications, setPublications] = useState<Publication[]>([
    {
      id: "1",
      title: "Deep Learning Approaches for Natural Language Processing",
      authors: ["Dr. Sarah Johnson", "Dr. Michael Chen"],
      venue: "ICML 2024",
      year: 2024,
      type: "CONFERENCE",
      status: "PUBLISHED",
      citations: 45,
      doi: "10.1234/icml.2024.001",
    },
    {
      id: "2",
      title: "Transformer Architectures: A Comprehensive Survey",
      authors: ["Dr. Sarah Johnson", "Dr. Emily Rodriguez", "Dr. John Smith"],
      venue: "Nature Machine Intelligence",
      year: 2024,
      type: "JOURNAL",
      status: "PUBLISHED",
      citations: 128,
      doi: "10.1038/nmi.2024.002",
    },
    {
      id: "3",
      title: "Neural Network Optimization Techniques",
      authors: ["Dr. Sarah Johnson"],
      venue: "NeurIPS 2025",
      year: 2025,
      type: "CONFERENCE",
      status: "ACCEPTED",
      citations: 0,
    },
  ])

  const handleAddPublication = () => {
    toast({
      title: "Publication Added",
      description: "Your publication has been added to your profile.",
    })
    setShowAddDialog(false)
  }

  const stats = {
    total: publications.length,
    published: publications.filter((p) => p.status === "PUBLISHED").length,
    citations: publications.reduce((sum, p) => sum + p.citations, 0),
    hIndex: 8, // Mock H-index
  }

  const getStatusColor = (status: Publication["status"]) => {
    const colors = {
      PUBLISHED: "bg-green-100 text-green-700 border-green-300",
      ACCEPTED: "bg-blue-100 text-blue-700 border-blue-300",
      UNDER_REVIEW: "bg-yellow-100 text-yellow-700 border-yellow-300",
      DRAFT: "bg-gray-100 text-gray-700 border-gray-300",
    }
    return colors[status]
  }

  const getTypeColor = (type: Publication["type"]) => {
    const colors = {
      JOURNAL: "bg-purple-100 text-purple-700 border-purple-300",
      CONFERENCE: "bg-blue-100 text-blue-700 border-blue-300",
      WORKSHOP: "bg-orange-100 text-orange-700 border-orange-300",
      PREPRINT: "bg-gray-100 text-gray-700 border-gray-300",
    }
    return colors[type]
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Publications</h1>
          <p className="text-muted-foreground">Your research publications and academic work</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Add Publication
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Publication</DialogTitle>
              <DialogDescription>Add a new publication to your academic profile</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="pub-title">Title</Label>
                <Input id="pub-title" placeholder="Publication title" />
              </div>
              <div>
                <Label htmlFor="pub-authors">Authors (comma separated)</Label>
                <Input id="pub-authors" placeholder="e.g., Dr. John Smith, Dr. Jane Doe" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="pub-venue">Venue</Label>
                  <Input id="pub-venue" placeholder="e.g., ICML 2025" />
                </div>
                <div>
                  <Label htmlFor="pub-year">Year</Label>
                  <Input id="pub-year" type="number" placeholder="e.g., 2025" />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="pub-type">Type</Label>
                  <Select>
                    <SelectTrigger id="pub-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="JOURNAL">Journal</SelectItem>
                      <SelectItem value="CONFERENCE">Conference</SelectItem>
                      <SelectItem value="WORKSHOP">Workshop</SelectItem>
                      <SelectItem value="PREPRINT">Preprint</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="pub-status">Status</Label>
                  <Select>
                    <SelectTrigger id="pub-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PUBLISHED">Published</SelectItem>
                      <SelectItem value="ACCEPTED">Accepted</SelectItem>
                      <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                      <SelectItem value="DRAFT">Draft</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="pub-doi">DOI (optional)</Label>
                <Input id="pub-doi" placeholder="e.g., 10.1234/example.2025.001" />
              </div>
              <div>
                <Label htmlFor="pub-abstract">Abstract</Label>
                <Textarea id="pub-abstract" placeholder="Publication abstract" rows={3} />
              </div>
              <Button className="w-full" onClick={handleAddPublication}>
                Add Publication
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Publications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div className="text-2xl font-bold">{stats.total}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Published</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.published}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Citations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.citations}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">H-Index</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.hIndex}</div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        {publications.map((pub) => (
          <Card key={pub.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <CardTitle className="text-lg leading-relaxed">{pub.title}</CardTitle>
                  <CardDescription className="mt-2">{pub.authors.join(", ")}</CardDescription>
                </div>
                <div className="flex flex-col gap-2">
                  <Badge className={getStatusColor(pub.status)}>{pub.status.replace("_", " ")}</Badge>
                  <Badge className={getTypeColor(pub.type)}>{pub.type}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>
                    {pub.venue} • {pub.year}
                  </span>
                  {pub.citations > 0 && <span>{pub.citations} citations</span>}
                </div>
                <div className="flex gap-2">
                  {pub.doi && (
                    <Button variant="ghost" size="sm" className="gap-2 bg-transparent">
                      <ExternalLink className="h-4 w-4" />
                      View DOI
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" className="gap-2 bg-transparent">
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
