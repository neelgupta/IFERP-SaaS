"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const conferenceSchema = z.object({
  name: z.string().min(1, "Conference name is required"),
  acronym: z.string().min(1, "Acronym is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  submissionDeadline: z.string().min(1, "Submission deadline is required"),
})

type ConferenceFormData = z.infer<typeof conferenceSchema>

export function OnboardingStepConference({
  organizationId,
  onComplete,
}: {
  organizationId: string
  onComplete: () => void
}) {
  const [loading, setLoading] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ConferenceFormData>({
    resolver: zodResolver(conferenceSchema),
  })

  const onSubmit = async (data: ConferenceFormData) => {
    setLoading(true)
    try {
      await fetch("/api/admin/conferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          startDate: data.submissionDeadline,
          endDate: data.submissionDeadline,
        }),
      })
      onComplete()
    } catch (error) {
      console.error("Failed to create conference:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <p className="text-sm text-muted-foreground mb-4">Create your first conference to start accepting submissions.</p>

      <div>
        <Label htmlFor="name">Conference Name *</Label>
        <Input id="name" {...register("name")} placeholder="International Conference on..." />
        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
      </div>

      <div>
        <Label htmlFor="acronym">Acronym *</Label>
        <Input id="acronym" {...register("acronym")} placeholder="ICAI 2025" />
        {errors.acronym && <p className="text-sm text-destructive mt-1">{errors.acronym.message}</p>}
      </div>

      <div>
        <Label htmlFor="description">Description *</Label>
        <Textarea id="description" rows={4} {...register("description")} placeholder="Describe your conference..." />
        {errors.description && <p className="text-sm text-destructive mt-1">{errors.description.message}</p>}
      </div>

      <div>
        <Label htmlFor="submissionDeadline">Submission Deadline *</Label>
        <Input id="submissionDeadline" type="date" {...register("submissionDeadline")} />
        {errors.submissionDeadline && (
          <p className="text-sm text-destructive mt-1">{errors.submissionDeadline.message}</p>
        )}
      </div>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Creating..." : "Create Conference"}
      </Button>
    </form>
  )
}
