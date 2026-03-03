"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { isEventOpsRole } from "@/lib/role-utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { ArrowLeft, CheckCircle2, UserPlus } from "lucide-react"

interface Conference {
  id: string
  name: string
}

interface Category {
  id: string
  name: string
  onSpotPrice: number
  currency: string
  categoryType: string
}

export default function WalkInRegistrationPage() {
  const { userRole } = useRole()
  const router = useRouter()
  const [conferences, setConferences] = useState<Conference[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedConference, setSelectedConference] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState<{ registrationNumber: string; amount: number; currency: string } | null>(null)
  const [error, setError] = useState("")

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    affiliation: "",
    country: "",
  })

  useEffect(() => {
    if (!isEventOpsRole(userRole) && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN") {
      router.push("/dashboard")
    }
  }, [userRole, router])

  useEffect(() => {
    async function fetchConferences() {
      try {
        const res = await fetch("/api/event-ops/registrations?limit=1")
        if (res.ok) {
          const data = await res.json()
          setConferences(data.conferences || [])
        }
      } catch (err) {
        console.error("Failed to fetch conferences:", err)
      }
    }
    fetchConferences()
  }, [])

  useEffect(() => {
    if (!selectedConference) {
      setCategories([])
      return
    }
    async function fetchCategories() {
      try {
        const res = await fetch(`/api/registration-categories?conferenceId=${selectedConference}`)
        if (res.ok) {
          const data = await res.json()
          setCategories(data.categories || [])
        }
      } catch (err) {
        console.error("Failed to fetch categories:", err)
      }
    }
    fetchCategories()
  }, [selectedConference])

  const selectedCategoryData = categories.find((c) => c.id === selectedCategory)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    try {
      const res = await fetch("/api/event-ops/registrations/walk-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          conferenceId: selectedConference,
          categoryId: selectedCategory,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setSuccess({
          registrationNumber: data.registrationNumber,
          amount: data.amount,
          currency: data.currency,
        })
      } else {
        const data = await res.json()
        setError(data.error || "Registration failed")
      }
    } catch (err) {
      setError("Network error. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setForm({ firstName: "", lastName: "", email: "", phone: "", affiliation: "", country: "" })
    setSelectedCategory("")
    setSuccess(null)
    setError("")
  }

  if (success) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.push("/event-ops/registrations")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Registrations
        </Button>

        <Card className="max-w-lg mx-auto">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="rounded-full bg-green-100 p-4">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold">Walk-in Registered</h2>
              <p className="text-muted-foreground">
                The attendee has been registered and checked in automatically.
              </p>
              <div className="bg-muted rounded-lg p-4 w-full space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Registration #</span>
                  <span className="font-mono font-bold">{success.registrationNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount (On-Spot)</span>
                  <span className="font-bold">{success.currency} {success.amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge className="bg-green-100 text-green-800">Checked In</Badge>
                </div>
              </div>
              <div className="flex gap-3 w-full">
                <Button className="flex-1" onClick={resetForm}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Register Another
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => router.push("/event-ops/registrations")}>
                  View All
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => router.push("/event-ops/registrations")}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Registrations
      </Button>

      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Walk-in Registration
          </CardTitle>
          <CardDescription>
            Register an on-site attendee at On-Spot pricing. They will be automatically checked in.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  required
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  required
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="affiliation">Affiliation</Label>
                <Input
                  id="affiliation"
                  value={form.affiliation}
                  onChange={(e) => setForm({ ...form, affiliation: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Conference *</Label>
                <Select value={selectedConference} onValueChange={setSelectedConference}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select conference" />
                  </SelectTrigger>
                  <SelectContent>
                    {conferences.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory} disabled={!selectedConference}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} - {c.currency || "INR"} {(c.onSpotPrice || 0).toLocaleString()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedCategoryData && (
              <div className="bg-muted rounded-lg p-4">
                <p className="text-sm text-muted-foreground">On-Spot Price</p>
                <p className="text-2xl font-bold">
                  {selectedCategoryData.currency || "INR"} {(selectedCategoryData.onSpotPrice || 0).toLocaleString()}
                </p>
              </div>
            )}

            {error && (
              <Alert variant="destructive">
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting || !selectedConference || !selectedCategory}
            >
              {isSubmitting ? "Registering..." : "Register Walk-in Attendee"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
