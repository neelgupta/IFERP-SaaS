"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, AlertCircle, Wand2, X, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  type FieldMapping,
  type DataSourceSegment,
  type SegmentCondition,
  type InternalField,
  type SegmentField,
  type SegmentOperator,
  type TransformRule,
  INTERNAL_FIELDS,
  SEGMENT_FIELDS,
  CONTACT_TYPES,
  TRANSFORM_RULES,
  COMMON_EXTERNAL_FIELDS,
  SEGMENT_OPERATORS,
} from "@/lib/data-sources/types"

interface DataSourceWizardProps {
  onComplete: (data: DataSourceConfig) => void
  onCancel: () => void
  isSaving?: boolean
  initialData?: DataSourceConfig & { id?: string }
  mode?: "create" | "edit"
}

export interface DataSourceConfig {
  id?: string
  name: string
  endpoint: string
  apiKey: string
  authType: string
  apiKeyHeaderName: string
  headers: string
  syncInterval: string
  fieldMappings: FieldMapping[]
  segments: DataSourceSegment[]
}

const STEPS = [
  { id: "connection", label: "Connect" },
  { id: "authentication", label: "Auth" },
  { id: "mapping", label: "Mapping" },
  { id: "segmentation", label: "Segments" },
]

export function DataSourceWizard({
  onComplete,
  onCancel,
  isSaving,
  initialData,
  mode = "create",
}: DataSourceWizardProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [config, setConfig] = useState<DataSourceConfig>(() => {
    if (initialData) {
      return {
        id: initialData.id,
        name: initialData.name || "",
        endpoint: initialData.endpoint || "",
        apiKey: initialData.apiKey || "",
        authType: initialData.authType || "api_key",
        apiKeyHeaderName: initialData.apiKeyHeaderName || "X-API-Key",
        headers: initialData.headers || "",
        syncInterval: initialData.syncInterval || "60",
        fieldMappings:
          initialData.fieldMappings?.length > 0
            ? initialData.fieldMappings
            : [{ id: "1", externalField: "email", internalField: "email", transformRule: "lowercase" }],
        segments: initialData.segments || [],
      }
    }
    return {
      name: "",
      endpoint: "",
      apiKey: "",
      authType: "api_key",
      apiKeyHeaderName: "X-API-Key",
      headers: "",
      syncInterval: "60",
      fieldMappings: [{ id: "1", externalField: "email", internalField: "email", transformRule: "lowercase" }],
      segments: [],
    }
  })
  const [testResult, setTestResult] = useState<{ success: boolean; fields: string[]; error?: string } | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [skipSegmentation, setSkipSegmentation] = useState(false)

  useEffect(() => {
    if (initialData) {
      setConfig({
        id: initialData.id,
        name: initialData.name || "",
        endpoint: initialData.endpoint || "",
        apiKey: initialData.apiKey || "",
        authType: initialData.authType || "api_key",
        apiKeyHeaderName: initialData.apiKeyHeaderName || "X-API-Key",
        headers: initialData.headers || "",
        syncInterval: initialData.syncInterval || "60",
        fieldMappings:
          initialData.fieldMappings?.length > 0
            ? initialData.fieldMappings
            : [{ id: "1", externalField: "email", internalField: "email", transformRule: "lowercase" }],
        segments: initialData.segments || [],
      })
      setCurrentStep(0)
      setTestResult(null)
    }
  }, [initialData])

  const handleNext = () => {
    if (currentStep === 2 && skipSegmentation) {
      onComplete(config)
      return
    }
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      onComplete(config)
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleTestConnection = async () => {
    setIsTesting(true)
    setTestResult(null)

    try {
      const response = await fetch("/api/data-sources/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: "REST_API",
          connectionConfig: {
            apiUrl: config.endpoint,
            apiKey: config.apiKey,
            authType: config.authType,
            apiKeyHeaderName: config.apiKeyHeaderName,
            headers: config.headers ? JSON.parse(config.headers) : {},
          },
        }),
      })

      const data = await response.json()

      if (data.success) {
        setTestResult({
          success: true,
          fields: data.fields || [
            "email",
            "full_name",
            "department",
            "country",
            "city",
            "type",
            "experience",
            "organization",
          ],
        })
      } else {
        setTestResult({
          success: false,
          fields: [],
          error: data.error || "Connection failed",
        })
      }
    } catch (error: any) {
      setTestResult({
        success: false,
        fields: [],
        error: error.message || "Failed to test connection",
      })
    } finally {
      setIsTesting(false)
    }
  }

  const handleAutoMap = () => {
    if (!testResult?.fields) return

    const autoMappings: FieldMapping[] = []
    const fieldMap: Record<string, InternalField> = {
      email: "email",
      email_address: "email",
      name: "fullName",
      full_name: "fullName",
      fullName: "fullName",
      phone: "phone",
      phone_number: "phone",
      department: "department",
      dept: "department",
      country: "country",
      country_code: "country",
      city: "city",
      location: "city",
      type: "contactType",
      category: "contactType",
      contact_type: "contactType",
      experience: "yearsExperience",
      exp_years: "yearsExperience",
      years_experience: "yearsExperience",
      company: "institution",
      organization: "institution",
      institution: "institution",
      tags: "tags",
      labels: "tags",
    }

    testResult.fields.forEach((field, index) => {
      const internalField = fieldMap[field.toLowerCase()]
      if (internalField) {
        autoMappings.push({
          id: `auto-${index}`,
          externalField: field,
          internalField,
          transformRule: internalField === "email" ? "lowercase" : "none",
        })
      }
    })

    if (autoMappings.length > 0) {
      setConfig({ ...config, fieldMappings: autoMappings })
    }
  }

  const addFieldMapping = () => {
    setConfig({
      ...config,
      fieldMappings: [
        ...config.fieldMappings,
        { id: Date.now().toString(), externalField: "", internalField: "fullName", transformRule: "none" },
      ],
    })
  }

  const removeFieldMapping = (id: string) => {
    setConfig({
      ...config,
      fieldMappings: config.fieldMappings.filter((m) => m.id !== id),
    })
  }

  const updateFieldMapping = (id: string, updates: Partial<FieldMapping>) => {
    setConfig({
      ...config,
      fieldMappings: config.fieldMappings.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    })
  }

  const addSegment = () => {
    const newSegment: DataSourceSegment = {
      id: Date.now().toString(),
      name: `Segment ${config.segments.length + 1}`,
      conditions: [
        {
          id: `cond-${Date.now()}`,
          field: "country",
          operator: "equals",
          value: "",
          conjunction: "AND",
        },
      ],
      autoSync: true,
    }
    setConfig({ ...config, segments: [...config.segments, newSegment] })
  }

  const removeSegment = (id: string) => {
    setConfig({
      ...config,
      segments: config.segments.filter((s) => s.id !== id),
    })
  }

  const updateSegment = (id: string, updates: Partial<DataSourceSegment>) => {
    setConfig({
      ...config,
      segments: config.segments.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    })
  }

  const addCondition = (segmentId: string) => {
    setConfig({
      ...config,
      segments: config.segments.map((s) => {
        if (s.id === segmentId) {
          return {
            ...s,
            conditions: [
              ...s.conditions,
              {
                id: `cond-${Date.now()}`,
                field: "department" as SegmentField,
                operator: "equals" as SegmentOperator,
                value: "",
                conjunction: "AND" as const,
              },
            ],
          }
        }
        return s
      }),
    })
  }

  const removeCondition = (segmentId: string, conditionId: string) => {
    setConfig({
      ...config,
      segments: config.segments.map((s) => {
        if (s.id === segmentId) {
          return {
            ...s,
            conditions: s.conditions.filter((c) => c.id !== conditionId),
          }
        }
        return s
      }),
    })
  }

  const updateCondition = (segmentId: string, conditionId: string, updates: Partial<SegmentCondition>) => {
    setConfig({
      ...config,
      segments: config.segments.map((s) => {
        if (s.id === segmentId) {
          return {
            ...s,
            conditions: s.conditions.map((c) => (c.id === conditionId ? { ...c, ...updates } : c)),
          }
        }
        return s
      }),
    })
  }

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return config.name.trim() !== "" && config.endpoint.trim() !== ""
      case 1:
        return config.authType === "none" || config.apiKey.trim() !== ""
      case 2:
        return config.fieldMappings.some((m) => m.internalField === "email" && m.externalField.trim() !== "")
      case 3:
        return true
      default:
        return false
    }
  }

  function getDynamicSegmentFields(
    detectedFields: string[],
  ): { value: string; label: string; type: "text" | "number" | "select" }[] {
    if (!detectedFields || detectedFields.length === 0) {
      return SEGMENT_FIELDS
    }

    // Map detected fields to segment fields with appropriate types
    return detectedFields.map((field) => {
      // Determine field type based on name patterns
      let type: "text" | "number" | "select" = "text"
      const lowerField = field.toLowerCase()

      if (
        lowerField.includes("year") ||
        lowerField.includes("experience") ||
        lowerField.includes("count") ||
        lowerField.includes("age")
      ) {
        type = "number"
      } else if (lowerField.includes("type") || lowerField.includes("status") || lowerField.includes("category")) {
        type = "select"
      }

      // Format label from snake_case to Title Case
      const label = field
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ")

      return { value: field, label, type }
    })
  }

  function getOperatorsForDynamicField(
    field: string,
    detectedFields: string[],
  ): { value: SegmentOperator; label: string }[] {
    const dynamicFields = getDynamicSegmentFields(detectedFields)
    const fieldDef = dynamicFields.find((f) => f.value === field)
    if (!fieldDef) {
      // Default to text operators
      return SEGMENT_OPERATORS.filter((op) => op.forTypes.includes("text"))
    }
    return SEGMENT_OPERATORS.filter((op) => op.forTypes.includes(fieldDef.type))
  }

  return (
    <div className="space-y-6 overflow-hidden">
      <div className="flex items-center justify-between flex-nowrap overflow-hidden">
        {STEPS.map((step, index) => (
          <div key={step.id} className="flex items-center min-w-0">
            <div
              className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium shrink-0 ${
                index < currentStep
                  ? "bg-primary text-primary-foreground"
                  : index === currentStep
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {index < currentStep ? <Check className="h-3 w-3" /> : index + 1}
            </div>
            <span
              className={`ml-1 text-xs truncate ${index === currentStep ? "font-medium" : "text-muted-foreground"}`}
            >
              {step.label}
            </span>
            {index < STEPS.length - 1 && (
              <div
                className={`w-4 sm:w-8 h-0.5 mx-1 sm:mx-2 shrink-0 ${index < currentStep ? "bg-primary" : "bg-muted"}`}
              />
            )}
          </div>
        ))}
      </div>

      <Separator />

      <div className="min-h-[400px]">
        {currentStep === 0 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Source Name</Label>
              <Input
                id="name"
                placeholder="e.g., Salesforce CRM, HubSpot, University Database"
                value={config.name}
                onChange={(e) => setConfig({ ...config, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endpoint">API Endpoint URL</Label>
              <Input
                id="endpoint"
                placeholder="https://api.example.com/v1/contacts"
                value={config.endpoint}
                onChange={(e) => setConfig({ ...config, endpoint: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                The REST API endpoint that returns contact/lead data in JSON format
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="interval">Sync Interval</Label>
              <Select
                value={config.syncInterval}
                onValueChange={(value) => setConfig({ ...config, syncInterval: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select interval" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">Every 15 minutes</SelectItem>
                  <SelectItem value="60">Every hour</SelectItem>
                  <SelectItem value="360">Every 6 hours</SelectItem>
                  <SelectItem value="1440">Daily</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {currentStep === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="authType">Authentication Type</Label>
              <Select value={config.authType} onValueChange={(value) => setConfig({ ...config, authType: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="api_key">API Key</SelectItem>
                  <SelectItem value="bearer">Bearer Token</SelectItem>
                  <SelectItem value="basic">Basic Auth</SelectItem>
                  <SelectItem value="none">No Authentication</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {config.authType === "none" && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800 font-medium">Warning: No Authentication</p>
                <p className="text-xs text-amber-700 mt-1">
                  This connection will not use any authentication. Only use this for public APIs.
                </p>
              </div>
            )}

            {config.authType !== "none" && (
              <>
                {config.authType === "api_key" && (
                  <div className="space-y-2">
                    <Label htmlFor="apiKeyHeaderName">Header Name</Label>
                    <Input
                      id="apiKeyHeaderName"
                      placeholder="X-API-Key"
                      value={config.apiKeyHeaderName}
                      onChange={(e) => setConfig({ ...config, apiKeyHeaderName: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      The header name to use for the API key (e.g., X-API-Key, Api-Key, Authorization)
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="apiKey">
                    {config.authType === "api_key"
                      ? "API Key"
                      : config.authType === "bearer"
                        ? "Bearer Token"
                        : "Credentials"}
                  </Label>
                  <Input
                    id="apiKey"
                    type="password"
                    placeholder={config.authType === "basic" ? "username:password" : "Enter your API key or token"}
                    value={config.apiKey}
                    onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                  />
                  {config.authType === "basic" && (
                    <p className="text-xs text-muted-foreground">Enter credentials in the format: username:password</p>
                  )}
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="headers">Custom Headers (Optional)</Label>
              <Textarea
                id="headers"
                placeholder={'{"X-Custom-Header": "value"}'}
                className="font-mono text-sm h-20"
                value={config.headers}
                onChange={(e) => setConfig({ ...config, headers: e.target.value })}
              />
            </div>

            <div className="pt-4">
              <Button onClick={handleTestConnection} disabled={isTesting} variant="outline">
                {isTesting ? "Testing..." : "Test Connection & Detect Fields"}
              </Button>
              {testResult && (
                <div
                  className={`mt-3 p-3 rounded-lg ${testResult.success ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}
                >
                  <p className={`text-sm font-medium ${testResult.success ? "text-green-800" : "text-red-800"}`}>
                    {testResult.success ? "Connection successful!" : "Connection failed"}
                  </p>
                  {testResult.error && <p className="text-xs text-red-700 mt-1">{testResult.error}</p>}
                  {testResult.success && testResult.fields.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs text-green-700 mb-1">Detected fields:</p>
                      <div className="flex flex-wrap gap-1">
                        {testResult.fields.map((field) => (
                          <Badge key={field} variant="secondary" className="text-xs">
                            {field}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Map External Fields to IFERP Fields</h3>
                <p className="text-sm text-muted-foreground">
                  Define how external API fields should map to IFERP contact properties
                </p>
              </div>
              {testResult?.fields && (
                <Button variant="outline" size="sm" onClick={handleAutoMap}>
                  <Wand2 className="h-4 w-4 mr-2" />
                  Auto-Map Fields
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {config.fieldMappings.map((mapping, index) => (
                <Card key={mapping.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">External Field</Label>
                          <Select
                            value={mapping.externalField}
                            onValueChange={(value) => updateFieldMapping(mapping.id, { externalField: value })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select field..." />
                            </SelectTrigger>
                            <SelectContent>
                              {(testResult?.fields && testResult.fields.length > 0
                                ? testResult.fields
                                : COMMON_EXTERNAL_FIELDS
                              ).map((field) => (
                                <SelectItem key={field} value={field}>
                                  {field}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">IFERP Field</Label>
                          <Select
                            value={mapping.internalField}
                            onValueChange={(value) =>
                              updateFieldMapping(mapping.id, {
                                internalField: value as InternalField,
                                customFieldName: value === "customData" ? mapping.customFieldName : undefined,
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {INTERNAL_FIELDS.map((field) => (
                                <SelectItem key={field.value} value={field.value}>
                                  {field.label}
                                  {field.required && <span className="text-red-500 ml-1">*</span>}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {mapping.internalField === "customData" && (
                          <div className="space-y-1">
                            <Label className="text-xs">Custom Field Name</Label>
                            <Input
                              placeholder="e.g., secondary_phone"
                              value={mapping.customFieldName || ""}
                              onChange={(e) => updateFieldMapping(mapping.id, { customFieldName: e.target.value })}
                            />
                          </div>
                        )}
                        <div className="space-y-1">
                          <Label className="text-xs">Transform</Label>
                          <Select
                            value={mapping.transformRule || "none"}
                            onValueChange={(value) =>
                              updateFieldMapping(mapping.id, { transformRule: value as TransformRule })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {TRANSFORM_RULES.map((rule) => (
                                <SelectItem key={rule.value} value={rule.value}>
                                  {rule.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeFieldMapping(mapping.id)}
                        disabled={mapping.internalField === "email"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Button variant="outline" onClick={addFieldMapping}>
              <Plus className="h-4 w-4 mr-2" />
              Add Field Mapping
            </Button>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5" />
              <p className="text-sm text-amber-800">
                The <strong>Email</strong> field mapping is required. All other fields are optional but recommended for
                segmentation.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3 border-t">
              <Switch id="skip-segmentation" checked={skipSegmentation} onCheckedChange={setSkipSegmentation} />
              <Label htmlFor="skip-segmentation" className="text-sm cursor-pointer">
                Skip segmentation — Import all contacts without filtering
              </Label>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-2">Create Segments</h3>
              <p className="text-sm text-muted-foreground">
                Define segments to filter and organize contacts. Each segment can be targeted in newsletter campaigns.
              </p>
            </div>

            {config.segments.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="p-6 text-center">
                  <p className="text-muted-foreground mb-4">
                    No segments defined. Create segments to organize your contacts for targeted campaigns.
                  </p>
                  <Button variant="outline" onClick={addSegment}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Segment
                  </Button>
                  <p className="text-sm text-muted-foreground mt-4">
                    Or{" "}
                    <button
                      type="button"
                      onClick={() => onComplete(config)}
                      className="text-primary underline underline-offset-2 hover:text-primary/80"
                    >
                      skip segmentation
                    </button>{" "}
                    to import all contacts
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {config.segments.map((segment) => (
                  <Card key={segment.id}>
                    <CardContent className="p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <Input
                          value={segment.name}
                          onChange={(e) => updateSegment(segment.id, { name: e.target.value })}
                          className="max-w-xs font-medium"
                          placeholder="Segment name"
                        />
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={segment.autoSync}
                              onCheckedChange={(checked) => updateSegment(segment.id, { autoSync: checked })}
                            />
                            <Label className="text-sm">Auto-sync</Label>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => removeSegment(segment.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2 pl-4 border-l-2 border-muted">
                        {segment.conditions.map((condition, condIndex) => (
                          <div key={condition.id} className="flex items-center gap-2">
                            {condIndex > 0 && (
                              <Select
                                value={condition.conjunction}
                                onValueChange={(value) =>
                                  updateCondition(segment.id, condition.id, { conjunction: value as "AND" | "OR" })
                                }
                              >
                                <SelectTrigger className="w-20">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="AND">AND</SelectItem>
                                  <SelectItem value="OR">OR</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                            {condIndex === 0 && <span className="w-20 text-sm text-muted-foreground">Where</span>}

                            <Select
                              value={condition.field}
                              onValueChange={(value) =>
                                updateCondition(segment.id, condition.id, {
                                  field: value as SegmentField,
                                  operator: "equals" as SegmentOperator,
                                  value: "",
                                })
                              }
                            >
                              <SelectTrigger className="w-44">
                                <SelectValue placeholder="Select field" />
                              </SelectTrigger>
                              <SelectContent>
                                {getDynamicSegmentFields(testResult?.fields || []).map((field) => (
                                  <SelectItem key={field.value} value={field.value}>
                                    {field.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>

                            <Select
                              value={condition.operator}
                              onValueChange={(value) =>
                                updateCondition(segment.id, condition.id, { operator: value as SegmentOperator })
                              }
                            >
                              <SelectTrigger className="w-40">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {getOperatorsForDynamicField(condition.field, testResult?.fields || []).map((op) => (
                                  <SelectItem key={op.value} value={op.value}>
                                    {op.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>

                            {(() => {
                              const dynamicFields = getDynamicSegmentFields(testResult?.fields || [])
                              const fieldDef = dynamicFields.find((f) => f.value === condition.field)
                              const fieldType = fieldDef?.type || "text"

                              if (
                                fieldType === "select" ||
                                condition.field === "contactType" ||
                                condition.field.toLowerCase().includes("type")
                              ) {
                                return (
                                  <Select
                                    value={condition.value as string}
                                    onValueChange={(value) => updateCondition(segment.id, condition.id, { value })}
                                  >
                                    <SelectTrigger className="w-40">
                                      <SelectValue placeholder="Select value" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {CONTACT_TYPES.map((type) => (
                                        <SelectItem key={type.value} value={type.value}>
                                          {type.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )
                              }

                              return (
                                <Input
                                  value={condition.value as string}
                                  onChange={(e) => updateCondition(segment.id, condition.id, { value: e.target.value })}
                                  placeholder={fieldType === "number" ? "e.g., 5" : "Value"}
                                  className="w-40"
                                  type={fieldType === "number" ? "number" : "text"}
                                />
                              )
                            })()}

                            {segment.conditions.length > 1 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => removeCondition(segment.id, condition.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        ))}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => addCondition(segment.id)}
                          className="text-muted-foreground"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add condition
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Separator />

      <div className="flex justify-between pt-4 border-t">
        <Button variant="outline" onClick={currentStep === 0 ? onCancel : handleBack} disabled={isSaving}>
          {currentStep === 0 ? (
            <>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </>
          ) : (
            <>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </>
          )}
        </Button>
        <Button onClick={handleNext} disabled={!canProceed() || isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : currentStep === STEPS.length - 1 || (currentStep === 2 && skipSegmentation) ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Complete Setup
            </>
          ) : (
            <>
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
