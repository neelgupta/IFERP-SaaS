import { type NextRequest, NextResponse } from "next/server"

// Mock KB articles - in production would query from database
const MOCK_ARTICLES = [
  {
    id: "article-1",
    title: "Getting Started with Your Conference Platform",
    slug: "getting-started-platform",
    content: "# Getting Started\n\nWelcome to the Conference Management System!",
    categoryId: "cat-getting-started",
    tags: ["getting-started", "setup"],
    views: 245,
    helpfulCount: 32,
    notHelpfulCount: 3,
    isPublished: true,
    createdAt: new Date("2024-01-15").toISOString(),
    updatedAt: new Date("2024-12-01").toISOString(),
  },
]

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const categoryId = searchParams.get("categoryId")
  const search = searchParams.get("search")

  let articles = MOCK_ARTICLES.filter((a) => a.isPublished)

  if (categoryId) {
    articles = articles.filter((a) => a.categoryId === categoryId)
  }

  if (search) {
    const searchLower = search.toLowerCase()
    articles = articles.filter(
      (a) =>
        a.title.toLowerCase().includes(searchLower) ||
        a.content.toLowerCase().includes(searchLower) ||
        a.tags.some((tag) => tag.toLowerCase().includes(searchLower)),
    )
  }

  return NextResponse.json({ articles })
}
