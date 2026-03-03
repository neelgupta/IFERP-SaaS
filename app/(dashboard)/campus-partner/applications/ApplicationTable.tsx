"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Eye } from "lucide-react"
import type { JSX } from "react"

interface Application {
  id: string
  name: string
  email: string
  institution: string
  type: "FACULTY" | "STUDENT"
  status: "PENDING" | "APPROVED" | "REJECTED"
  appliedDate: string
  documents: string[]
}

interface ApplicationTableProps {
  applications: Application[]
  onViewDetails: (app: Application) => void
  getStatusBadge: (status: Application["status"]) => JSX.Element
}

export default function ApplicationTable({ applications, onViewDetails, getStatusBadge }: ApplicationTableProps) {
  if (applications.length === 0) {
    return <div className="py-8 text-center text-muted-foreground">No applications found</div>
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead className="hidden sm:table-cell">Email</TableHead>
            <TableHead className="hidden md:table-cell">Institution</TableHead>
            <TableHead className="hidden lg:table-cell">Type</TableHead>
            <TableHead className="hidden sm:table-cell">Applied Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {applications.map((app) => (
            <TableRow key={app.id}>
              <TableCell className="font-medium">{app.name}</TableCell>
              <TableCell className="hidden sm:table-cell">{app.email}</TableCell>
              <TableCell className="hidden md:table-cell">{app.institution}</TableCell>
              <TableCell className="hidden lg:table-cell">
                <Badge variant="outline">{app.type}</Badge>
              </TableCell>
              <TableCell className="hidden sm:table-cell">{new Date(app.appliedDate).toLocaleDateString()}</TableCell>
              <TableCell>{getStatusBadge(app.status)}</TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" onClick={() => onViewDetails(app)} className="gap-1">
                  <Eye className="h-4 w-4" />
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
