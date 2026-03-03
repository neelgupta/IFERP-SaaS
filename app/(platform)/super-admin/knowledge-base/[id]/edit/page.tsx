"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ArrowLeft, Save, Eye } from "lucide-react"
import { MOCK_KB_ARTICLES, MOCK_KB_CATEGORIES } from "@/lib/data/mock-kb-articles"

interface EditArticlePageProps {
  params: Promise<{
    id: string
  }>
}

export default function EditArticlePage({ params }: EditArticlePageProps) {
  const router = useRouter()
  const [articleId, setArticleId] = useState<string>("")
  const [title, setTitle] = useState("")
  const [slug, setSlug] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [excerpt, setExcerpt] = useState("")
  const [content, setContent] = useState("")
  const [isPublished, setIsPublished] = useState(false)
  const [viewCount, setViewCount] = useState(0)
  const [helpfulCount, setHelpfulCount] = useState(0)
  const [notHelpfulCount, setNotHelpfulCount] = useState(0)

  useEffect(() => {
    params.then((resolvedParams) => {
      setArticleId(resolvedParams.id)
      // Load article data
      const article = MOCK_KB_ARTICLES.find((a) => a.id === resolvedParams.id)
      if (article) {
        setTitle(article.title)
        setSlug(article.slug)
        setCategoryId(article.categoryId)
        setExcerpt(article.excerpt)
        setContent(article.content)
        setIsPublished(article.isPublished)
        setViewCount(article.viewCount)
        setHelpfulCount(article.helpfulCount)
        setNotHelpfulCount(article.notHelpfulCount)
      }
    })
  }, [params])

  const handleSave = async () => {
    console.log("[v0] Updating article:", articleId, {
      title,
      slug,
      categoryId,
      excerpt,
      content,
      isPublished,
    })
    router.push("/super-admin/knowledge-base")
  }

  const helpfulRate =
    helpfulCount + notHelpfulCount > 0 ? ((helpfulCount / (helpfulCount + notHelpfulCount)) * 100).toFixed(0) : 0

  if (!articleId) {
    return <div>Loading...</div>
  }

  return (
    <div>
      <Button variant="ghost" className="gap-2 mb-6" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4" />
        Back to Knowledge Base
      </Button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Edit Article</h1>
        <p className="text-muted-foreground">Update your help article content and settings</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Article Title</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" />
              </div>

              <div>
                <Label htmlFor="slug">URL Slug</Label>
                <Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="mt-1.5" />
                <p className="text-xs text-muted-foreground mt-1">Will be accessible at: /help/category/{slug}</p>
              </div>

              <div>
                <Label htmlFor="excerpt">Short Description</Label>
                <Textarea
                  id="excerpt"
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
                    <SelectValue />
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
            <h3 className="font-semibold mb-4">Analytics</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Views</span>
                <span className="font-medium">{viewCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Helpful</span>
                <span className="font-medium text-green-600">{helpfulCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Not Helpful</span>
                <span className="font-medium text-red-600">{notHelpfulCount}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-sm text-muted-foreground">Helpful Rate</span>
                <span className="font-bold">{helpfulRate}%</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold mb-4">Actions</h3>
            <div className="space-y-2">
              <Button className="w-full gap-2" onClick={handleSave}>
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
              <Button
                variant="outline"
                className="w-full gap-2 bg-transparent"
                onClick={() => window.open(`/help/${slug}`, "_blank")}
              >
                <Eye className="h-4 w-4" />
                Preview
              </Button>
              <Button variant="outline" className="w-full bg-transparent" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
