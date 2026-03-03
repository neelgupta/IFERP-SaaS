import { type NextRequest, NextResponse } from "next/server"

// Mock author/paper data - in real app this would query Submission table
const mockAuthors = [
  {
    id: "1",
    name: "Dr. Sarah Johnson",
    paperId: "P2024-001",
    paperTitle: "Machine Learning in Healthcare Diagnostics",
    email: "sarah.j@university.edu",
  },
  {
    id: "2",
    name: "Prof. Michael Chen",
    paperId: "P2024-015",
    paperTitle: "Quantum Computing Applications in Cryptography",
    email: "m.chen@research.org",
  },
  {
    id: "3",
    name: "Dr. Emily Rodriguez",
    paperId: "P2024-008",
    paperTitle: "Sustainable Energy Solutions for Urban Development",
    email: "emily.r@greentech.edu",
  },
  {
    id: "4",
    name: "Prof. Aisha Patel",
    paperId: "P2024-012",
    paperTitle: "Blockchain Technology in Supply Chain Management",
    email: "a.patel@business.edu",
  },
  {
    id: "5",
    name: "Dr. James Wilson",
    paperId: "P2024-022",
    paperTitle: "Artificial Intelligence in Autonomous Vehicles",
    email: "j.wilson@automotive.org",
  },
]

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("q")?.toLowerCase() || ""
  const includeEmail = searchParams.get("includeEmail") === "true" // Only for admins

  if (!query) {
    return NextResponse.json({ results: [] })
  }

  const results = mockAuthors
    .filter(
      (author) =>
        author.name.toLowerCase().includes(query) ||
        author.paperId.toLowerCase().includes(query) ||
        author.paperTitle.toLowerCase().includes(query),
    )
    .map((author) => ({
      id: author.id,
      name: author.name,
      paperId: author.paperId,
      paperTitle: author.paperTitle,
      // Only include email for admin users
      ...(includeEmail && { email: author.email }),
    }))

  return NextResponse.json({ results })
}
