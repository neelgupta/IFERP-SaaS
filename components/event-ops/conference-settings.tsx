"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Settings,
  QrCode,
  Bell,
  BarChart3,
  Clock,
  Users,
  Volume2,
  Camera,
  Mail,
  AlertTriangle,
  Loader2,
  Save,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function ConferenceSettings() {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState("general")

  // General Settings
  const [generalSettings, setGeneralSettings] = useState({
    defaultSessionDuration: "60",
    defaultBreakDuration: "15",
    timezone: "Asia/Kolkata",
    capacityAlertThreshold: "90",
    autoStartSessions: false,
    allowLateCheckin: true,
    lateCheckinWindow: "15",
  })

  // QR Scanner Settings
  const [qrSettings, setQrSettings] = useState({
    autoApproveCheckins: true,
    soundOnScan: true,
    vibrationOnScan: true,
    showAttendeePhoto: true,
    showAttendeeDetails: true,
    scanCooldown: "5",
    allowDuplicateScans: false,
    offlineMode: true,
  })

  // Notification Settings
  const [notificationSettings, setNotificationSettings] = useState({
    sessionStartAlert: true,
    sessionStartMinutes: "10",
    capacityWarning: true,
    noShowAlert: true,
    noShowThreshold: "15",
    vipArrivalAlert: true,
    dailySummaryEmail: true,
    realTimeAlerts: true,
  })

  // Reporting Settings
  const [reportingSettings, setReportingSettings] = useState({
    autoGenerateReports: true,
    reportFrequency: "daily",
    includeAttendanceStats: true,
    includeSessionMetrics: true,
    includeNoShowAnalysis: true,
    dashboardRefreshRate: "30",
    exportFormat: "pdf",
  })

  const handleSave = async () => {
    setSaving(true)
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setSaving(false)
    toast({
      title: "Settings saved",
      description: "Your conference settings have been updated successfully.",
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Conference Settings</h1>
        <p className="text-muted-foreground mt-2">
          Configure conference operations, check-in, notifications, and reporting preferences
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-flex">
          <TabsTrigger value="general" className="gap-2">
            <Settings className="h-4 w-4 hidden sm:inline" />
            General
          </TabsTrigger>
          <TabsTrigger value="checkin" className="gap-2">
            <QrCode className="h-4 w-4 hidden sm:inline" />
            Check-in
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4 hidden sm:inline" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="reporting" className="gap-2">
            <BarChart3 className="h-4 w-4 hidden sm:inline" />
            Reporting
          </TabsTrigger>
        </TabsList>

        {/* General Settings Tab */}
        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Session Defaults
              </CardTitle>
              <CardDescription>Configure default timing settings for conference sessions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="sessionDuration">Default Session Duration</Label>
                  <Select
                    value={generalSettings.defaultSessionDuration}
                    onValueChange={(value) => setGeneralSettings({ ...generalSettings, defaultSessionDuration: value })}
                  >
                    <SelectTrigger id="sessionDuration">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="45">45 minutes</SelectItem>
                      <SelectItem value="60">60 minutes</SelectItem>
                      <SelectItem value="90">90 minutes</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="breakDuration">Default Break Duration</Label>
                  <Select
                    value={generalSettings.defaultBreakDuration}
                    onValueChange={(value) => setGeneralSettings({ ...generalSettings, defaultBreakDuration: value })}
                  >
                    <SelectTrigger id="breakDuration">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="20">20 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Time Zone</Label>
                  <Select
                    value={generalSettings.timezone}
                    onValueChange={(value) => setGeneralSettings({ ...generalSettings, timezone: value })}
                  >
                    <SelectTrigger id="timezone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                      <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                      <SelectItem value="Europe/London">London (GMT)</SelectItem>
                      <SelectItem value="Europe/Paris">Central European (CET)</SelectItem>
                      <SelectItem value="Asia/Tokyo">Japan (JST)</SelectItem>
                      <SelectItem value="Asia/Singapore">Singapore (SGT)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="capacityThreshold">Capacity Alert Threshold</Label>
                  <Select
                    value={generalSettings.capacityAlertThreshold}
                    onValueChange={(value) => setGeneralSettings({ ...generalSettings, capacityAlertThreshold: value })}
                  >
                    <SelectTrigger id="capacityThreshold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="70">70%</SelectItem>
                      <SelectItem value="80">80%</SelectItem>
                      <SelectItem value="90">90%</SelectItem>
                      <SelectItem value="95">95%</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Attendance Rules
              </CardTitle>
              <CardDescription>Configure attendance and check-in policies</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Auto-start Sessions</p>
                  <p className="text-sm text-muted-foreground">
                    Automatically mark sessions as started at scheduled time
                  </p>
                </div>
                <Switch
                  checked={generalSettings.autoStartSessions}
                  onCheckedChange={(checked) => setGeneralSettings({ ...generalSettings, autoStartSessions: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Allow Late Check-in</p>
                  <p className="text-sm text-muted-foreground">Allow attendees to check in after session has started</p>
                </div>
                <Switch
                  checked={generalSettings.allowLateCheckin}
                  onCheckedChange={(checked) => setGeneralSettings({ ...generalSettings, allowLateCheckin: checked })}
                />
              </div>
              {generalSettings.allowLateCheckin && (
                <div className="ml-6 space-y-2">
                  <Label htmlFor="lateWindow">Late Check-in Window</Label>
                  <Select
                    value={generalSettings.lateCheckinWindow}
                    onValueChange={(value) => setGeneralSettings({ ...generalSettings, lateCheckinWindow: value })}
                  >
                    <SelectTrigger id="lateWindow" className="w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 minutes</SelectItem>
                      <SelectItem value="10">10 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">No limit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Check-in / QR Scanner Tab */}
        <TabsContent value="checkin" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="h-5 w-5" />
                QR Scanner Settings
              </CardTitle>
              <CardDescription>Configure how the QR scanner behaves during check-in</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Auto-approve Check-ins</p>
                  <p className="text-sm text-muted-foreground">
                    Automatically approve valid QR codes without manual confirmation
                  </p>
                </div>
                <Switch
                  checked={qrSettings.autoApproveCheckins}
                  onCheckedChange={(checked) => setQrSettings({ ...qrSettings, autoApproveCheckins: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Allow Duplicate Scans</p>
                  <p className="text-sm text-muted-foreground">Allow the same QR code to be scanned multiple times</p>
                </div>
                <Switch
                  checked={qrSettings.allowDuplicateScans}
                  onCheckedChange={(checked) => setQrSettings({ ...qrSettings, allowDuplicateScans: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Offline Mode</p>
                  <p className="text-sm text-muted-foreground">Cache data for check-ins without internet connection</p>
                </div>
                <Switch
                  checked={qrSettings.offlineMode}
                  onCheckedChange={(checked) => setQrSettings({ ...qrSettings, offlineMode: checked })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scanCooldown">Scan Cooldown Period</Label>
                <Select
                  value={qrSettings.scanCooldown}
                  onValueChange={(value) => setQrSettings({ ...qrSettings, scanCooldown: value })}
                >
                  <SelectTrigger id="scanCooldown" className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">No cooldown</SelectItem>
                    <SelectItem value="3">3 seconds</SelectItem>
                    <SelectItem value="5">5 seconds</SelectItem>
                    <SelectItem value="10">10 seconds</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Minimum time between scans to prevent accidental double-scans
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5" />
                Display & Feedback
              </CardTitle>
              <CardDescription>Configure what information is shown after a successful scan</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Show Attendee Photo</p>
                  <p className="text-sm text-muted-foreground">Display attendee photo for visual verification</p>
                </div>
                <Switch
                  checked={qrSettings.showAttendeePhoto}
                  onCheckedChange={(checked) => setQrSettings({ ...qrSettings, showAttendeePhoto: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Show Attendee Details</p>
                  <p className="text-sm text-muted-foreground">Display name, organization, and registration type</p>
                </div>
                <Switch
                  checked={qrSettings.showAttendeeDetails}
                  onCheckedChange={(checked) => setQrSettings({ ...qrSettings, showAttendeeDetails: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Sound on Scan</p>
                    <p className="text-sm text-muted-foreground">Play audio feedback on successful scan</p>
                  </div>
                </div>
                <Switch
                  checked={qrSettings.soundOnScan}
                  onCheckedChange={(checked) => setQrSettings({ ...qrSettings, soundOnScan: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Vibration on Scan</p>
                  <p className="text-sm text-muted-foreground">Vibrate device on successful scan (mobile only)</p>
                </div>
                <Switch
                  checked={qrSettings.vibrationOnScan}
                  onCheckedChange={(checked) => setQrSettings({ ...qrSettings, vibrationOnScan: checked })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Real-time Alerts
              </CardTitle>
              <CardDescription>Configure alerts for conference operations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Session Start Alerts</p>
                  <p className="text-sm text-muted-foreground">Get notified before sessions are about to start</p>
                </div>
                <Switch
                  checked={notificationSettings.sessionStartAlert}
                  onCheckedChange={(checked) =>
                    setNotificationSettings({ ...notificationSettings, sessionStartAlert: checked })
                  }
                />
              </div>
              {notificationSettings.sessionStartAlert && (
                <div className="ml-6 space-y-2">
                  <Label htmlFor="alertMinutes">Alert Before</Label>
                  <Select
                    value={notificationSettings.sessionStartMinutes}
                    onValueChange={(value) =>
                      setNotificationSettings({ ...notificationSettings, sessionStartMinutes: value })
                    }
                  >
                    <SelectTrigger id="alertMinutes" className="w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 minutes</SelectItem>
                      <SelectItem value="10">10 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Capacity Warnings</p>
                  <p className="text-sm text-muted-foreground">Alert when session capacity reaches threshold</p>
                </div>
                <Switch
                  checked={notificationSettings.capacityWarning}
                  onCheckedChange={(checked) =>
                    setNotificationSettings({ ...notificationSettings, capacityWarning: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">VIP Arrival Alerts</p>
                  <p className="text-sm text-muted-foreground">Get notified when VIP attendees check in</p>
                </div>
                <Switch
                  checked={notificationSettings.vipArrivalAlert}
                  onCheckedChange={(checked) =>
                    setNotificationSettings({ ...notificationSettings, vipArrivalAlert: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Real-time Push Alerts</p>
                  <p className="text-sm text-muted-foreground">Receive push notifications for critical events</p>
                </div>
                <Switch
                  checked={notificationSettings.realTimeAlerts}
                  onCheckedChange={(checked) =>
                    setNotificationSettings({ ...notificationSettings, realTimeAlerts: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                No-show Monitoring
              </CardTitle>
              <CardDescription>Configure alerts for registered attendees who don&apos;t show up</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">No-show Alerts</p>
                  <p className="text-sm text-muted-foreground">
                    Get notified when registered attendees don&apos;t check in
                  </p>
                </div>
                <Switch
                  checked={notificationSettings.noShowAlert}
                  onCheckedChange={(checked) =>
                    setNotificationSettings({ ...notificationSettings, noShowAlert: checked })
                  }
                />
              </div>
              {notificationSettings.noShowAlert && (
                <div className="ml-6 space-y-2">
                  <Label htmlFor="noShowThreshold">Alert After</Label>
                  <Select
                    value={notificationSettings.noShowThreshold}
                    onValueChange={(value) =>
                      setNotificationSettings({ ...notificationSettings, noShowThreshold: value })
                    }
                  >
                    <SelectTrigger id="noShowThreshold" className="w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10 minutes after start</SelectItem>
                      <SelectItem value="15">15 minutes after start</SelectItem>
                      <SelectItem value="30">30 minutes after start</SelectItem>
                      <SelectItem value="60">Session end</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email Reports
              </CardTitle>
              <CardDescription>Configure automated email report delivery</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Daily Summary Email</p>
                  <p className="text-sm text-muted-foreground">Receive a daily summary of conference activity</p>
                </div>
                <Switch
                  checked={notificationSettings.dailySummaryEmail}
                  onCheckedChange={(checked) =>
                    setNotificationSettings({ ...notificationSettings, dailySummaryEmail: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reporting Tab */}
        <TabsContent value="reporting" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Automatic Reports
              </CardTitle>
              <CardDescription>Configure automatic report generation settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Auto-generate Reports</p>
                  <p className="text-sm text-muted-foreground">Automatically generate reports at scheduled intervals</p>
                </div>
                <Switch
                  checked={reportingSettings.autoGenerateReports}
                  onCheckedChange={(checked) =>
                    setReportingSettings({ ...reportingSettings, autoGenerateReports: checked })
                  }
                />
              </div>
              {reportingSettings.autoGenerateReports && (
                <div className="ml-6 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="reportFrequency">Report Frequency</Label>
                    <Select
                      value={reportingSettings.reportFrequency}
                      onValueChange={(value) => setReportingSettings({ ...reportingSettings, reportFrequency: value })}
                    >
                      <SelectTrigger id="reportFrequency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="exportFormat">Export Format</Label>
                    <Select
                      value={reportingSettings.exportFormat}
                      onValueChange={(value) => setReportingSettings({ ...reportingSettings, exportFormat: value })}
                    >
                      <SelectTrigger id="exportFormat">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pdf">PDF</SelectItem>
                        <SelectItem value="excel">Excel</SelectItem>
                        <SelectItem value="csv">CSV</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Report Contents</CardTitle>
              <CardDescription>Choose what data to include in generated reports</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Attendance Statistics</p>
                  <p className="text-sm text-muted-foreground">Include check-in rates, no-shows, and late arrivals</p>
                </div>
                <Switch
                  checked={reportingSettings.includeAttendanceStats}
                  onCheckedChange={(checked) =>
                    setReportingSettings({ ...reportingSettings, includeAttendanceStats: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Session Metrics</p>
                  <p className="text-sm text-muted-foreground">Include session duration, capacity usage, and timing</p>
                </div>
                <Switch
                  checked={reportingSettings.includeSessionMetrics}
                  onCheckedChange={(checked) =>
                    setReportingSettings({ ...reportingSettings, includeSessionMetrics: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">No-show Analysis</p>
                  <p className="text-sm text-muted-foreground">Include detailed no-show patterns and trends</p>
                </div>
                <Switch
                  checked={reportingSettings.includeNoShowAnalysis}
                  onCheckedChange={(checked) =>
                    setReportingSettings({ ...reportingSettings, includeNoShowAnalysis: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dashboard Settings</CardTitle>
              <CardDescription>Configure real-time dashboard behavior</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="refreshRate">Dashboard Refresh Rate</Label>
                <Select
                  value={reportingSettings.dashboardRefreshRate}
                  onValueChange={(value) => setReportingSettings({ ...reportingSettings, dashboardRefreshRate: value })}
                >
                  <SelectTrigger id="refreshRate" className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">Every 10 seconds</SelectItem>
                    <SelectItem value="30">Every 30 seconds</SelectItem>
                    <SelectItem value="60">Every minute</SelectItem>
                    <SelectItem value="300">Every 5 minutes</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">How often the dashboard data automatically refreshes</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} size="lg">
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save All Settings
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
