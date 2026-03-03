"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Save } from "lucide-react"
import { MOCK_KB_CATEGORIES } from "@/lib/data/mock-kb-articles"

export default function NewArticlePage() {
  const router = useRouter()
  const [title, setTitle] = useState("")
  const [slug, setSlug] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [excerpt, setExcerpt] = useState("")
  const [content, setContent] = useState("")
  const [isPublished, setIsPublished] = useState(false)

  const handleTitleChange = (value: string) => {
    setTitle(value)
    // Auto-generate slug from title
    const autoSlug = value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
    setSlug(autoSlug)
  }

  const handleSave = async () => {
    // TODO: Implement API call to create article
    console.log("[v0] Creating article:", {
      title,
      slug,
      categoryId,
      excerpt,
      content,
      isPublished,
    })
    router.push("/super-admin/knowledge-base")
  }

  return (
    <div>
      <Button variant="ghost" className="gap-2 mb-6" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4" />
        Back to Knowledge Base
      </Button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Create New Article</h1>
        <p className="text-muted-foreground">Write a help article for your users</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Article Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., How to Create Your First Conference"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="slug">URL Slug</Label>
                <Input
                  id="slug"
                  placeholder="auto-generated-from-title"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mt-1.5"
                />
                <p className="text-xs text-muted-foreground mt-1">Will be accessible at: /help/category/{slug}</p>
              </div>

              <div>
                <Label htmlFor="excerpt">Short Description</Label>
                <Textarea
                  id="excerpt"
                  placeholder="Brief summary of what this article covers..."
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  rows={2}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="content">Article Content (Markdown)</Label>
                <Textarea
                  id="content"
                  placeholder="# Main Heading

Write your article content here using Markdown formatting...

## Subheading

- Bullet point 1
- Bullet point 2

**Bold text** and *italic text*"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={20}
                  className="mt-1.5 font-mono text-sm"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-semibold mb-4">Settings</h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger id="category" className="mt-1.5">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {MOCK_KB_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <Label htmlFor="published">Publish Article</Label>
                  <p className="text-xs text-muted-foreground">Make visible to users</p>
                </div>
                <Switch id="published" checked={isPublished} onCheckedChange={setIsPublished} />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold mb-4">Actions</h3>
            <div className="space-y-2">
              <Button className="w-full gap-2" onClick={handleSave}>
                <Save className="h-4 w-4" />
                {isPublished ? "Publish Article" : "Save as Draft"}
              </Button>
              <Button variant="outline" className="w-full bg-transparent" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </Card>

          <Card className="p-6 bg-muted/50">
            <h3 className="font-semibold mb-2">Markdown Tips</h3>
            <div className="text-sm text-muted-foreground space-y-1">
              <p># Heading 1</p>
              <p>## Heading 2</p>
              <p>**Bold text**</p>
              <p>*Italic text*</p>
              <p>- Bullet list</p>
              <p>1. Numbered list</p>
              <p>[Link text](url)</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
