"use client"

import { useState } from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SubmissionData } from "../submission-wizard"
import { Plus, Trash2, GripVertical, User } from "lucide-react"
import { countries } from "@/lib/countries"

interface CoAuthor {
  id?: string
  email: string
  firstName: string
  lastName: string
  affiliation: string
  country: string
  orcid: string
  isCorresponding: boolean
}

interface StepAuthorsProps {
  data: SubmissionData
  updateData: (updates: Partial<SubmissionData>) => void
}

const emptyAuthor: CoAuthor = {
  email: "",
  firstName: "",
  lastName: "",
  affiliation: "",
  country: "",
  orcid: "",
  isCorresponding: false,
}

export function StepAuthors({ data, updateData }: StepAuthorsProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [authorForm, setAuthorForm] = useState<CoAuthor>(emptyAuthor)

  const openAddDialog = () => {
    setAuthorForm(emptyAuthor)
    setEditingIndex(null)
    setIsDialogOpen(true)
  }

  const openEditDialog = (index: number) => {
    setAuthorForm(data.coAuthors[index])
    setEditingIndex(index)
    setIsDialogOpen(true)
  }

  const saveAuthor = () => {
    if (!authorForm.email || !authorForm.firstName || !authorForm.lastName) return

    const newCoAuthors = [...data.coAuthors]
    if (editingIndex !== null) {
      newCoAuthors[editingIndex] = authorForm
    } else {
      newCoAuthors.push(authorForm)
    }
    updateData({ coAuthors: newCoAuthors })
    setIsDialogOpen(false)
  }

  const removeAuthor = (index: number) => {
    updateData({ coAuthors: data.coAuthors.filter((_, i) => i !== index) })
  }

  const moveAuthor = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= data.coAuthors.length) return

    const newCoAuthors = [...data.coAuthors]
    const temp = newCoAuthors[index]
    newCoAuthors[index] = newCoAuthors[newIndex]
    newCoAuthors[newIndex] = temp
    updateData({ coAuthors: newCoAuthors })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Co-Authors</h3>
          <p className="text-sm text-muted-foreground">
            Add co-authors to your submission. You can reorder them by dragging.
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add Author
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingIndex !== null ? "Edit Author" : "Add Co-Author"}</DialogTitle>
              <DialogDescription>Enter the details of the co-author.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={authorForm.firstName}
                    onChange={(e) => setAuthorForm({ ...authorForm, firstName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={authorForm.lastName}
                    onChange={(e) => setAuthorForm({ ...authorForm, lastName: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={authorForm.email}
                  onChange={(e) => setAuthorForm({ ...authorForm, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="affiliation">Affiliation</Label>
                <Input
                  id="affiliation"
                  value={authorForm.affiliation}
                  onChange={(e) => setAuthorForm({ ...authorForm, affiliation: e.target.value })}
                  placeholder="University or Organization"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Select
                  value={authorForm.country}
                  onValueChange={(value) => setAuthorForm({ ...authorForm, country: value })}
                >
                  <SelectTrigger id="country">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map((country) => (
                      <SelectItem key={country.code} value={country.code}>
                        {country.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="orcid">ORCID</Label>
                <Input
                  id="orcid"
                  value={authorForm.orcid}
                  onChange={(e) => setAuthorForm({ ...authorForm, orcid: e.target.value })}
                  placeholder="0000-0000-0000-0000"
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="corresponding"
                  checked={authorForm.isCorresponding}
                  onCheckedChange={(checked) => setAuthorForm({ ...authorForm, isCorresponding: !!checked })}
                />
                <Label htmlFor="corresponding" className="cursor-pointer">
                  Corresponding author
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={saveAuthor}
                disabled={!authorForm.email || !authorForm.firstName || !authorForm.lastName}
              >
                {editingIndex !== null ? "Save Changes" : "Add Author"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {data.coAuthors.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <User className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="font-medium">No co-authors added</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Click the button above to add co-authors to your submission.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {data.coAuthors.map((author, index) => (
            <Card key={index}>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => moveAuthor(index, "up")}
                    disabled={index === 0}
                  >
                    <GripVertical className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">
                      {author.firstName} {author.lastName}
                    </span>
                    {author.isCorresponding && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Corresponding</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{author.email}</p>
                  {author.affiliation && <p className="text-xs text-muted-foreground">{author.affiliation}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => openEditDialog(index)}>
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeAuthor(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
