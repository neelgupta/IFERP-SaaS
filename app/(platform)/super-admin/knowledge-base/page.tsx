"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Search, Eye, ThumbsUp, ThumbsDown, Edit, Trash2 } from "lucide-react"
import { MOCK_KB_ARTICLES, MOCK_KB_CATEGORIES } from "@/lib/data/mock-kb-articles"

export default function KnowledgeBasePage() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")

  const filteredArticles = MOCK_KB_ARTICLES.filter((article) => {
    const matchesSearch =
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.excerpt.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesCategory = filterCategory === "all" || article.categoryId === filterCategory

    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "published" && article.isPublished) ||
      (filterStatus === "draft" && !article.isPublished)

    return matchesSearch && matchesCategory && matchesStatus
  })

  const getCategoryName = (categoryId: string) => {
    return MOCK_KB_CATEGORIES.find((cat) => cat.id === categoryId)?.name || "Unknown"
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Knowledge Base Management</h1>
          <p className="text-muted-foreground">Create and manage help articles for users</p>
        </div>
        <Button className="gap-2" onClick={() => router.push("/super-admin/knowledge-base/new")}>
          <Plus className="h-4 w-4" />
          Create Article
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 mb-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger>
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {MOCK_KB_CATEGORIES.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger>
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4 mb-6">
        <Card className="p-4">
          <div className="text-2xl font-bold mb-1">{MOCK_KB_ARTICLES.length}</div>
          <div className="text-sm text-muted-foreground">Total Articles</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold mb-1">{MOCK_KB_ARTICLES.filter((a) => a.isPublished).length}</div>
          <div className="text-sm text-muted-foreground">Published</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold mb-1">
            {MOCK_KB_ARTICLES.reduce((sum, a) => sum + a.viewCount, 0).toLocaleString()}
          </div>
          <div className="text-sm text-muted-foreground">Total Views</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold mb-1">
            {(
              (MOCK_KB_ARTICLES.reduce((sum, a) => sum + a.helpfulCount, 0) /
                MOCK_KB_ARTICLES.reduce((sum, a) => sum + a.helpfulCount + a.notHelpfulCount, 1)) *
              100
            ).toFixed(0)}
            %
          </div>
          <div className="text-sm text-muted-foreground">Helpful Rate</div>
        </Card>
      </div>

      {/* Articles List */}
      <div className="space-y-3">
        {filteredArticles.map((article) => (
          <Card key={article.id} className="p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-semibold text-lg truncate">{article.title}</h3>
                  <Badge variant={article.isPublished ? "default" : "secondary"}>
                    {article.isPublished ? "Published" : "Draft"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{article.excerpt}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Badge variant="outline">{getCategoryName(article.categoryId)}</Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {article.viewCount}
                  </div>
                  <div className="flex items-center gap-1">
                    <ThumbsUp className="h-4 w-4 text-green-600" />
                    {article.helpfulCount}
                  </div>
                  <div className="flex items-center gap-1">
                    <ThumbsDown className="h-4 w-4 text-red-600" />
                    {article.notHelpfulCount}
                  </div>
                  <div className="ml-auto">Updated {new Date(article.updatedAt).toLocaleDateString()}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 bg-transparent"
                  onClick={() => router.push(`/super-admin/knowledge-base/${article.id}/edit`)}
                >
                  <Edit className="h-4 w-4" />
                  Edit
                </Button>
                <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredArticles.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground mb-4">No articles found matching your filters</p>
          <Button onClick={() => router.push("/super-admin/knowledge-base/new")}>Create Your First Article</Button>
        </Card>
      )}
    </div>
  )
}
