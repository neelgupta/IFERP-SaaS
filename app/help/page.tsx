import Link from "next/link"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Book, CreditCard, Box, AlertCircle } from "lucide-react"

const categories = [
  {
    id: "cat-getting-started",
    name: "Getting Started",
    slug: "getting-started",
    description: "Quick start guides and introductions",
    icon: Book,
    articleCount: 5,
  },
  {
    id: "cat-conference",
    name: "Conference Management",
    slug: "conference-management",
    description: "Managing conferences and submissions",
    icon: Box,
    articleCount: 12,
  },
  {
    id: "cat-billing",
    name: "Billing & Subscriptions",
    slug: "billing",
    description: "Payment, invoices, and plan management",
    icon: CreditCard,
    articleCount: 8,
  },
  {
    id: "cat-troubleshooting",
    name: "Troubleshooting",
    slug: "troubleshooting",
    description: "Common issues and solutions",
    icon: AlertCircle,
    articleCount: 15,
  },
]

export default function HelpCenterPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b">
        <div className="container mx-auto px-6 py-16 text-center">
          <h1 className="text-4xl font-bold mb-4">How can we help you?</h1>
          <p className="text-lg text-muted-foreground mb-8">Search our knowledge base or browse by category</p>

          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input placeholder="Search for articles..." className="pl-12 h-14 text-lg" />
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold mb-6">Browse by Category</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {categories.map((category) => {
            const Icon = category.icon
            return (
              <Link key={category.id} href={`/help/${category.slug}`}>
                <Card className="p-6 hover:border-primary transition-colors cursor-pointer h-full">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-2">{category.name}</h3>
                      <p className="text-sm text-muted-foreground mb-3">{category.description}</p>
                      <p className="text-sm text-primary">{category.articleCount} articles →</p>
                    </div>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>

        <div className="mt-12 text-center">
          <p className="text-muted-foreground mb-4">Can't find what you're looking for?</p>
          <Link href="/dashboard/support/tickets/new">
            <Button size="lg">Create Support Ticket</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
