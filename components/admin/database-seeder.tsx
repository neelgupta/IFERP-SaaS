"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Database, AlertTriangle, CheckCircle, Loader2 } from "lucide-react"

interface SeedConfig {
  users: number
  conferences: number
  submissionsPerConference: number
  reviewersPerSubmission: number
  includePayments: boolean
  includeCertificates: boolean
}

export function DatabaseSeeder() {
  const [config, setConfig] = useState<SeedConfig>({
    users: 50,
    conferences: 3,
    submissionsPerConference: 100,
    reviewersPerSubmission: 3,
    includePayments: true,
    includeCertificates: true,
  })
  const [seeding, setSeeding] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState<"idle" | "seeding" | "success" | "error">("idle")
  const [message, setMessage] = useState("")

  const handleQuickSeed = async () => {
    setSeeding(true)
    setStatus("seeding")
    setProgress(0)

    try {
      const response = await fetch("/api/admin/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "quick" }),
      })

      if (response.ok) {
        setStatus("success")
        setMessage("Quick seed completed successfully!")
        setProgress(100)
      } else {
        const data = await response.json()
        setStatus("error")
        setMessage(data.error || "Seeding failed")
      }
    } catch (error) {
      setStatus("error")
      setMessage("An error occurred during seeding")
    } finally {
      setSeeding(false)
    }
  }

  const handleAdvancedSeed = async () => {
    setSeeding(true)
    setStatus("seeding")
    setProgress(0)

    try {
      const response = await fetch("/api/admin/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "advanced", config }),
      })

      if (response.ok) {
        setStatus("success")
        setMessage("Advanced seed completed successfully!")
        setProgress(100)
      } else {
        const data = await response.json()
        setStatus("error")
        setMessage(data.error || "Seeding failed")
      }
    } catch (error) {
      setStatus("error")
      setMessage("An error occurred during seeding")
    } finally {
      setSeeding(false)
    }
  }

  const handleClearData = async () => {
    if (!confirm("Are you sure you want to clear all data? This action cannot be undone.")) {
      return
    }

    setSeeding(true)
    setStatus("seeding")

    try {
      const response = await fetch("/api/admin/seed", {
        method: "DELETE",
      })

      if (response.ok) {
        setStatus("success")
        setMessage("All data cleared successfully!")
      } else {
        setStatus("error")
        setMessage("Failed to clear data")
      }
    } catch (error) {
      setStatus("error")
      setMessage("An error occurred")
    } finally {
      setSeeding(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Database Seeding</h1>
        <p className="text-muted-foreground">Populate the database with demo data for testing</p>
      </div>

      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Warning</AlertTitle>
        <AlertDescription>
          Seeding will add data to your database. Use with caution in production environments.
        </AlertDescription>
      </Alert>

      {status !== "idle" && (
        <Alert variant={status === "error" ? "destructive" : status === "success" ? "default" : "default"}>
          {status === "seeding" && <Loader2 className="h-4 w-4 animate-spin" />}
          {status === "success" && <CheckCircle className="h-4 w-4" />}
          {status === "error" && <AlertTriangle className="h-4 w-4" />}
          <AlertTitle>
            {status === "seeding" ? "Seeding in progress..." : status === "success" ? "Success" : "Error"}
          </AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      {seeding && <Progress value={progress} className="w-full" />}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Quick Seed
            </CardTitle>
            <CardDescription>Quickly populate the database with a standard set of demo data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">This will create:</p>
            <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
              <li>10 users (authors, reviewers, admins)</li>
              <li>2 conferences with tracks</li>
              <li>20 submissions with reviews</li>
              <li>Sample payments and certificates</li>
            </ul>
            <Button onClick={handleQuickSeed} disabled={seeding} className="w-full">
              {seeding ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Seeding...
                </>
              ) : (
                "Run Quick Seed"
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Advanced Seed
            </CardTitle>
            <CardDescription>Customize the amount and type of data to generate</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Number of Users</Label>
                <Input
                  type="number"
                  value={config.users}
                  onChange={(e) => setConfig({ ...config, users: Number.parseInt(e.target.value) || 0 })}
                  min={1}
                  max={1000}
                />
              </div>
              <div>
                <Label>Number of Conferences</Label>
                <Input
                  type="number"
                  value={config.conferences}
                  onChange={(e) => setConfig({ ...config, conferences: Number.parseInt(e.target.value) || 0 })}
                  min={1}
                  max={10}
                />
              </div>
              <div>
                <Label>Submissions per Conference</Label>
                <Input
                  type="number"
                  value={config.submissionsPerConference}
                  onChange={(e) =>
                    setConfig({ ...config, submissionsPerConference: Number.parseInt(e.target.value) || 0 })
                  }
                  min={1}
                  max={500}
                />
              </div>
              <div>
                <Label>Reviewers per Submission</Label>
                <Input
                  type="number"
                  value={config.reviewersPerSubmission}
                  onChange={(e) =>
                    setConfig({ ...config, reviewersPerSubmission: Number.parseInt(e.target.value) || 0 })
                  }
                  min={1}
                  max={5}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="payments"
                  checked={config.includePayments}
                  onCheckedChange={(checked) => setConfig({ ...config, includePayments: checked as boolean })}
                />
                <Label htmlFor="payments">Include sample payments</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="certificates"
                  checked={config.includeCertificates}
                  onCheckedChange={(checked) => setConfig({ ...config, includeCertificates: checked as boolean })}
                />
                <Label htmlFor="certificates">Include sample certificates</Label>
              </div>
            </div>
            <Button onClick={handleAdvancedSeed} disabled={seeding} className="w-full">
              {seeding ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Seeding...
                </>
              ) : (
                "Run Advanced Seed"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>Clear all data from the database. This action cannot be undone.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={handleClearData} disabled={seeding}>
            Clear All Data
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
