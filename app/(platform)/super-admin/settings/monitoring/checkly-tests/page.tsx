"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import {
  Play,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  Zap,
  FileCode,
  ArrowLeft,
  Plus,
  Trash2,
  Edit,
  Copy,
  MoreVertical,
} from "lucide-react"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"

interface PlaywrightTest {
  id: string
  name: string
  file: string
  tags: string[]
  enabled: boolean
  lastRun: string | null
  lastStatus: "passed" | "failed" | "skipped" | null
  avgDuration: number | null
  frequency: number
  locations: string[]
}

interface CheckGroup {
  id: string
  name: string
  logicalId: string
  tags: string[]
  enabled: boolean
  testsCount: number
  frequency: number
  locations: string[]
}

const AVAILABLE_LOCATIONS = [
  { id: "us-east-1", name: "US East (N. Virginia)" },
  { id: "us-west-1", name: "US West (N. California)" },
  { id: "eu-west-1", name: "EU West (Ireland)" },
  { id: "eu-central-1", name: "EU Central (Frankfurt)" },
  { id: "ap-southeast-1", name: "Asia Pacific (Singapore)" },
  { id: "ap-northeast-1", name: "Asia Pacific (Tokyo)" },
]

const FREQUENCY_OPTIONS = [
  { value: 1, label: "Every 1 minute" },
  { value: 5, label: "Every 5 minutes" },
  { value: 10, label: "Every 10 minutes" },
  { value: 15, label: "Every 15 minutes" },
  { value: 30, label: "Every 30 minutes" },
  { value: 60, label: "Every hour" },
  { value: 1440, label: "Every day" },
]

// Mock data for demo
const mockTests: PlaywrightTest[] = [
  {
    id: "1",
    name: "should display login page correctly",
    file: "e2e/auth.spec.ts",
    tags: ["@auth", "@smoke"],
    enabled: true,
    lastRun: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    lastStatus: "passed",
    avgDuration: 2340,
    frequency: 10,
    locations: ["us-east-1", "eu-west-1"],
  },
  {
    id: "2",
    name: "should show validation errors for empty fields",
    file: "e2e/auth.spec.ts",
    tags: ["@auth", "@critical"],
    enabled: true,
    lastRun: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    lastStatus: "passed",
    avgDuration: 1890,
    frequency: 10,
    locations: ["us-east-1", "eu-west-1"],
  },
  {
    id: "3",
    name: "should show error for invalid credentials",
    file: "e2e/auth.spec.ts",
    tags: ["@auth", "@critical"],
    enabled: true,
    lastRun: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    lastStatus: "failed",
    avgDuration: 5200,
    frequency: 10,
    locations: ["us-east-1"],
  },
  {
    id: "4",
    name: "should redirect to dashboard after successful login",
    file: "e2e/auth.spec.ts",
    tags: ["@auth", "@critical"],
    enabled: true,
    lastRun: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    lastStatus: "passed",
    avgDuration: 4500,
    frequency: 10,
    locations: ["us-east-1", "eu-west-1", "ap-southeast-1"],
  },
  {
    id: "5",
    name: "should load homepage correctly",
    file: "e2e/navigation.spec.ts",
    tags: ["@smoke", "@critical"],
    enabled: true,
    lastRun: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    lastStatus: "passed",
    avgDuration: 1200,
    frequency: 5,
    locations: ["us-east-1", "eu-west-1"],
  },
  {
    id: "6",
    name: "should display dashboard with key metrics",
    file: "e2e/dashboard.spec.ts",
    tags: ["@critical"],
    enabled: true,
    lastRun: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    lastStatus: "passed",
    avgDuration: 3200,
    frequency: 10,
    locations: ["us-east-1"],
  },
  {
    id: "7",
    name: "should return healthy status from health endpoint",
    file: "e2e/api-health.spec.ts",
    tags: ["@smoke", "@critical"],
    enabled: true,
    lastRun: new Date(Date.now() - 1000 * 60 * 1).toISOString(),
    lastStatus: "passed",
    avgDuration: 450,
    frequency: 1,
    locations: ["us-east-1", "eu-west-1", "ap-southeast-1"],
  },
  {
    id: "8",
    name: "should validate required fields",
    file: "e2e/forms.spec.ts",
    tags: ["@critical"],
    enabled: false,
    lastRun: null,
    lastStatus: null,
    avgDuration: null,
    frequency: 15,
    locations: ["us-east-1"],
  },
]

const mockCheckGroups: CheckGroup[] = [
  {
    id: "cg-1",
    name: "Critical User Flows",
    logicalId: "critical-user-flows",
    tags: ["@critical"],
    enabled: true,
    testsCount: 6,
    frequency: 10,
    locations: ["us-east-1", "eu-west-1"],
  },
  {
    id: "cg-2",
    name: "Authentication Flows",
    logicalId: "auth-flows",
    tags: ["@auth"],
    enabled: true,
    testsCount: 4,
    frequency: 10,
    locations: ["us-east-1", "eu-west-1", "ap-southeast-1"],
  },
  {
    id: "cg-3",
    name: "Smoke Tests",
    logicalId: "smoke-tests",
    tags: ["@smoke"],
    enabled: true,
    testsCount: 4,
    frequency: 5,
    locations: ["us-east-1"],
  },
]

export default function ChecklyTestsPage() {
  const [tests, setTests] = useState<PlaywrightTest[]>(mockTests)
  const [checkGroups, setCheckGroups] = useState<CheckGroup[]>(mockCheckGroups)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [editingGroup, setEditingGroup] = useState<CheckGroup | null>(null)
  const [showNewGroupDialog, setShowNewGroupDialog] = useState(false)
  const [newGroup, setNewGroup] = useState({
    name: "",
    logicalId: "",
    tags: [] as string[],
    frequency: 10,
    locations: ["us-east-1"],
  })
  const { toast } = useToast()

  // Get all unique tags
  const allTags = Array.from(new Set(tests.flatMap((t) => t.tags)))

  // Filter tests based on search and tags
  const filteredTests = tests.filter((test) => {
    const matchesSearch =
      test.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.file.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesTags = selectedTags.length === 0 || selectedTags.some((tag) => test.tags.includes(tag))
    return matchesSearch && matchesTags
  })

  const handleToggleTest = (testId: string) => {
    setTests((prev) => prev.map((test) => (test.id === testId ? { ...test, enabled: !test.enabled } : test)))
    toast({
      title: "Test Updated",
      description: "Test monitoring status has been updated.",
    })
  }

  const handleToggleGroup = (groupId: string) => {
    setCheckGroups((prev) =>
      prev.map((group) => (group.id === groupId ? { ...group, enabled: !group.enabled } : group)),
    )
    toast({
      title: "Check Group Updated",
      description: "Check group status has been updated.",
    })
  }

  const handleRunTest = async (testId: string) => {
    setLoading(true)
    // Simulate running test
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setTests((prev) =>
      prev.map((test) =>
        test.id === testId
          ? {
              ...test,
              lastRun: new Date().toISOString(),
              lastStatus: Math.random() > 0.2 ? "passed" : "failed",
            }
          : test,
      ),
    )
    setLoading(false)
    toast({
      title: "Test Executed",
      description: "Test has been run successfully.",
    })
  }

  const handleSaveGroup = () => {
    if (editingGroup) {
      setCheckGroups((prev) => prev.map((g) => (g.id === editingGroup.id ? editingGroup : g)))
      setEditingGroup(null)
      toast({
        title: "Check Group Updated",
        description: "Check group configuration has been saved.",
      })
    }
  }

  const handleCreateGroup = () => {
    const group: CheckGroup = {
      id: `cg-${Date.now()}`,
      ...newGroup,
      enabled: true,
      testsCount: tests.filter((t) => newGroup.tags.some((tag) => t.tags.includes(tag))).length,
    }
    setCheckGroups((prev) => [...prev, group])
    setShowNewGroupDialog(false)
    setNewGroup({
      name: "",
      logicalId: "",
      tags: [],
      frequency: 10,
      locations: ["us-east-1"],
    })
    toast({
      title: "Check Group Created",
      description: "New check group has been created.",
    })
  }

  const handleDeleteGroup = (groupId: string) => {
    setCheckGroups((prev) => prev.filter((g) => g.id !== groupId))
    toast({
      title: "Check Group Deleted",
      description: "Check group has been removed.",
    })
  }

  const handleSyncWithCheckly = async () => {
    setLoading(true)
    // Simulate sync
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setLoading(false)
    toast({
      title: "Synced with Checkly",
      description: "Test configurations have been synced to Checkly.",
    })
  }

  const passedTests = tests.filter((t) => t.lastStatus === "passed").length
  const failedTests = tests.filter((t) => t.lastStatus === "failed").length
  const enabledTests = tests.filter((t) => t.enabled).length

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Link href="/super-admin/settings/monitoring">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Playwright Test Management</h1>
            <p className="text-muted-foreground mt-1">Configure which Playwright tests run as Checkly monitors</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleSyncWithCheckly} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Sync to Checkly
          </Button>
          <Button onClick={() => setShowNewGroupDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Check Group
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <FileCode className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Tests</p>
                <p className="text-2xl font-bold">{tests.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-green-500/10">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Passed</p>
                <p className="text-2xl font-bold">{passedTests}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-red-500/10">
                <XCircle className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Failed</p>
                <p className="text-2xl font-bold">{failedTests}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-violet-500/10">
                <Zap className="h-5 w-5 text-violet-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Enabled</p>
                <p className="text-2xl font-bold">{enabledTests}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="groups" className="space-y-6">
        <TabsList>
          <TabsTrigger value="groups">Check Groups</TabsTrigger>
          <TabsTrigger value="tests">Individual Tests</TabsTrigger>
        </TabsList>

        {/* Check Groups Tab */}
        <TabsContent value="groups" className="space-y-4">
          <div className="grid gap-4">
            {checkGroups.map((group) => (
              <Card key={group.id}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Switch checked={group.enabled} onCheckedChange={() => handleToggleGroup(group.id)} />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{group.name}</h3>
                          <Badge variant="outline" className="font-mono text-xs">
                            {group.logicalId}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <FileCode className="h-3 w-3" />
                            {group.testsCount} tests
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Every {group.frequency} min
                          </span>
                          <span className="flex items-center gap-1">
                            <Globe className="h-3 w-3" />
                            {group.locations.length} locations
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {group.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditingGroup(group)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Copy className="h-4 w-4 mr-2" />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600" onClick={() => handleDeleteGroup(group.id)}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Individual Tests Tab */}
        <TabsContent value="tests" className="space-y-4">
          {/* Search and Filter */}
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Filter className="h-4 w-4 mr-2" />
                  Filter by Tag
                  {selectedTags.length > 0 && (
                    <Badge className="ml-2" variant="secondary">
                      {selectedTags.length}
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {allTags.map((tag) => (
                  <DropdownMenuItem
                    key={tag}
                    onClick={() => {
                      setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
                    }}
                  >
                    <Checkbox checked={selectedTags.includes(tag)} className="mr-2" />
                    {tag}
                  </DropdownMenuItem>
                ))}
                {selectedTags.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setSelectedTags([])}>Clear filters</DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Tests List */}
          <div className="space-y-2">
            {filteredTests.map((test) => (
              <Card key={test.id}>
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Switch checked={test.enabled} onCheckedChange={() => handleToggleTest(test.id)} />
                      <div>
                        <div className="flex items-center gap-2">
                          {test.lastStatus === "passed" && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                          {test.lastStatus === "failed" && <XCircle className="h-4 w-4 text-red-500" />}
                          {!test.lastStatus && <Clock className="h-4 w-4 text-muted-foreground" />}
                          <span className="font-medium">{test.name}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                          <span className="font-mono text-xs">{test.file}</span>
                          {test.avgDuration && <span>{(test.avgDuration / 1000).toFixed(1)}s avg</span>}
                          {test.lastRun && <span>Last run {new Date(test.lastRun).toLocaleTimeString()}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {test.tags.map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleRunTest(test.id)} disabled={loading}>
                        <Play className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Group Dialog */}
      <Dialog open={!!editingGroup} onOpenChange={() => setEditingGroup(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Check Group</DialogTitle>
            <DialogDescription>Configure the check group settings for Checkly monitoring.</DialogDescription>
          </DialogHeader>
          {editingGroup && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={editingGroup.name}
                  onChange={(e) => setEditingGroup({ ...editingGroup, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Logical ID</Label>
                <Input
                  value={editingGroup.logicalId}
                  onChange={(e) => setEditingGroup({ ...editingGroup, logicalId: e.target.value })}
                  className="font-mono"
                />
              </div>
              <div className="space-y-2">
                <Label>Frequency</Label>
                <Select
                  value={String(editingGroup.frequency)}
                  onValueChange={(v) => setEditingGroup({ ...editingGroup, frequency: Number.parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCY_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={String(opt.value)}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Locations</Label>
                <div className="grid grid-cols-2 gap-2">
                  {AVAILABLE_LOCATIONS.map((loc) => (
                    <div key={loc.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={editingGroup.locations.includes(loc.id)}
                        onCheckedChange={(checked) => {
                          setEditingGroup({
                            ...editingGroup,
                            locations: checked
                              ? [...editingGroup.locations, loc.id]
                              : editingGroup.locations.filter((l) => l !== loc.id),
                          })
                        }}
                      />
                      <span className="text-sm">{loc.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingGroup(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveGroup}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Group Dialog */}
      <Dialog open={showNewGroupDialog} onOpenChange={setShowNewGroupDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Check Group</DialogTitle>
            <DialogDescription>Create a new check group to monitor tests matching specific tags.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={newGroup.name}
                onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                placeholder="e.g., Critical User Flows"
              />
            </div>
            <div className="space-y-2">
              <Label>Logical ID</Label>
              <Input
                value={newGroup.logicalId}
                onChange={(e) => setNewGroup({ ...newGroup, logicalId: e.target.value })}
                placeholder="e.g., critical-user-flows"
                className="font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label>Tags to Monitor</Label>
              <div className="flex flex-wrap gap-2">
                {allTags.map((tag) => (
                  <Badge
                    key={tag}
                    variant={newGroup.tags.includes(tag) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      setNewGroup({
                        ...newGroup,
                        tags: newGroup.tags.includes(tag)
                          ? newGroup.tags.filter((t) => t !== tag)
                          : [...newGroup.tags, tag],
                      })
                    }}
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select
                value={String(newGroup.frequency)}
                onValueChange={(v) => setNewGroup({ ...newGroup, frequency: Number.parseInt(v) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FREQUENCY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={String(opt.value)}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Locations</Label>
              <div className="grid grid-cols-2 gap-2">
                {AVAILABLE_LOCATIONS.map((loc) => (
                  <div key={loc.id} className="flex items-center gap-2">
                    <Checkbox
                      checked={newGroup.locations.includes(loc.id)}
                      onCheckedChange={(checked) => {
                        setNewGroup({
                          ...newGroup,
                          locations: checked
                            ? [...newGroup.locations, loc.id]
                            : newGroup.locations.filter((l) => l !== loc.id),
                        })
                      }}
                    />
                    <span className="text-sm">{loc.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewGroupDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateGroup}
              disabled={!newGroup.name || !newGroup.logicalId || newGroup.tags.length === 0}
            >
              Create Group
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
