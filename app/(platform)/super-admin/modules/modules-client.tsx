"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit, Eye, Settings, AlertCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

interface Module {
  id: string
  name: string
  description: string
  pricingModel: string
  price: number
  isActive: boolean
  status: string
  features: string[]
}

interface ModulesClientPageProps {
  modules: Module[]
  moduleStats: Record<string, { subscriptions: number; revenue: number }>
  totalRevenue: number
}

export function ModulesClientPage({ modules, moduleStats, totalRevenue }: ModulesClientPageProps) {
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDetailsDialog, setShowDetailsDialog] = useState(false)
  const [showSettingsDialog, setShowSettingsDialog] = useState(false)
  const [selectedModule, setSelectedModule] = useState<Module | null>(null)

  const [moduleName, setModuleName] = useState("")
  const [moduleDescription, setModuleDescription] = useState("")
  const [pricingModel, setPricingModel] = useState("INCLUDED")
  const [price, setPrice] = useState("")

  const { toast } = useToast()

  const handleCreateModule = () => {
    toast({
      title: "Module Created",
      description: `${moduleName} module has been created successfully`,
    })
    setShowCreateDialog(false)
    setModuleName("")
    setModuleDescription("")
    setPricingModel("INCLUDED")
    setPrice("")
  }

  const handleEditModule = () => {
    toast({
      title: "Module Updated",
      description: `${selectedModule?.name} has been updated successfully`,
    })
    setShowEditDialog(false)
    setSelectedModule(null)
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Platform Modules</h1>
          <p className="text-muted-foreground">Manage available modules and features</p>
        </div>
        <Button className="gap-2" onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4" />
          Create New Module
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card className="p-6">
          <div className="text-2xl font-bold">{modules.length}</div>
          <div className="text-sm text-muted-foreground">Total Modules</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">{modules.filter((m) => m.isActive).length}</div>
          <div className="text-sm text-muted-foreground">Active Modules</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">{modules.filter((m) => m.status === "PLANNING").length}</div>
          <div className="text-sm text-muted-foreground">Coming Soon</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
          <div className="text-sm text-muted-foreground">Module Revenue/mo</div>
        </Card>
      </div>

      <div className="space-y-4">
        {modules.map((module) => {
          const stats = moduleStats[module.id] || { subscriptions: 0, revenue: 0 }
          const isPlaceholder = module.status === "PLANNING"

          return (
            <Card key={module.id} className={isPlaceholder ? "border-dashed bg-muted/20" : ""}>
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-bold">{module.name}</h3>
                      <Badge
                        variant={
                          module.status === "PRODUCTION"
                            ? "default"
                            : module.status === "PLANNING"
                              ? "outline"
                              : "secondary"
                        }
                      >
                        {module.status === "PRODUCTION"
                          ? "Active"
                          : module.status === "PLANNING"
                            ? "Coming Soon"
                            : "Beta"}
                      </Badge>
                      {module.pricingModel === "INCLUDED" && <Badge variant="secondary">Included in Plans</Badge>}
                      {module.pricingModel === "ADDON" && (
                        <Badge variant="secondary">Add-on (+${module.price}/month)</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{module.description}</p>

                    {isPlaceholder && (
                      <div className="mt-3 flex items-center gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-sm">This module is in planning phase.</span>
                      </div>
                    )}

                    {!isPlaceholder && module.features.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm font-medium mb-2">Key Features:</p>
                        <ul className="grid grid-cols-2 gap-2">
                          {module.features.slice(0, 6).map((feature, idx) => (
                            <li key={idx} className="text-sm text-muted-foreground flex items-center gap-2">
                              <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                              {feature}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="text-right ml-6">
                    <div className="mb-4">
                      <div className="text-2xl font-bold">{stats.subscriptions}</div>
                      <div className="text-sm text-muted-foreground">Organizations</div>
                    </div>
                    {module.pricingModel === "ADDON" && (
                      <div>
                        <div className="text-lg font-semibold">${stats.revenue.toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">Revenue/month</div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 bg-transparent"
                    disabled={isPlaceholder}
                    onClick={() => {
                      setSelectedModule(module)
                      setShowEditDialog(true)
                    }}
                  >
                    <Edit className="h-4 w-4" />
                    {isPlaceholder ? "Configure" : "Edit Module"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 bg-transparent"
                    disabled={isPlaceholder}
                    onClick={() => {
                      setSelectedModule(module)
                      setShowDetailsDialog(true)
                    }}
                  >
                    <Eye className="h-4 w-4" />
                    View Details
                  </Button>
                  {!isPlaceholder && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 bg-transparent"
                      onClick={() => {
                        setSelectedModule(module)
                        setShowSettingsDialog(true)
                      }}
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Dialogs */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Module</DialogTitle>
            <DialogDescription>Add a new module to the platform</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Module Name</Label>
              <Input
                placeholder="e.g., Advanced Analytics"
                value={moduleName}
                onChange={(e) => setModuleName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Brief description"
                value={moduleDescription}
                onChange={(e) => setModuleDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Pricing Model</Label>
              <Select value={pricingModel} onValueChange={setPricingModel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INCLUDED">Included in Plans</SelectItem>
                  <SelectItem value="ADDON">Add-on (Extra Cost)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {pricingModel === "ADDON" && (
              <div className="space-y-2">
                <Label>Price per Month</Label>
                <Input type="number" placeholder="29" value={price} onChange={(e) => setPrice(e.target.value)} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateModule} disabled={!moduleName || !moduleDescription}>
              Create Module
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Module: {selectedModule?.name}</DialogTitle>
            <DialogDescription>Update module details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Module Name</Label>
              <Input defaultValue={selectedModule?.name} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea defaultValue={selectedModule?.description} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditModule}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedModule?.name}</DialogTitle>
            <DialogDescription>{selectedModule?.description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <h4 className="font-semibold mb-2">Features</h4>
              <ul className="space-y-2">
                {selectedModule?.features.map((feature, idx) => (
                  <li key={idx} className="text-sm flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Pricing</h4>
              <p className="text-sm text-muted-foreground">
                {selectedModule?.pricingModel === "INCLUDED"
                  ? "Included in all subscription plans"
                  : `Add-on: $${selectedModule?.price}/month`}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowDetailsDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Module Settings: {selectedModule?.name}</DialogTitle>
            <DialogDescription>Configure module-specific settings</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Module-specific configuration options will be displayed here.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowSettingsDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
