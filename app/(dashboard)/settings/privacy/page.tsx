import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Shield, Download, Trash2, Eye, FileText } from "lucide-react"

export default async function PrivacySettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Privacy & Data Protection</h1>
        <p className="text-muted-foreground">
          Manage your privacy preferences and exercise your data rights under GDPR.
        </p>
      </div>

      {/* Privacy Consents */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Privacy Consents
          </CardTitle>
          <CardDescription>Control what data we can collect and process</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b">
            <div>
              <div className="font-medium">Performance Diagnostics</div>
              <div className="text-sm text-muted-foreground">Collect aggregated performance metrics</div>
            </div>
            <Badge variant="secondary">Granted</Badge>
          </div>
          <div className="flex items-center justify-between py-3 border-b">
            <div>
              <div className="font-medium">Usage Analytics</div>
              <div className="text-sm text-muted-foreground">Track feature usage patterns</div>
            </div>
            <Badge variant="outline">Not Granted</Badge>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <div className="font-medium">Proactive Support Alerts</div>
              <div className="text-sm text-muted-foreground">Activity-based recommendations</div>
            </div>
            <Badge variant="outline">Not Granted</Badge>
          </div>
          <Button variant="outline" className="w-full bg-transparent">
            Update Consent Preferences
          </Button>
        </CardContent>
      </Card>

      {/* Data Rights */}
      <Card>
        <CardHeader>
          <CardTitle>Your Data Rights</CardTitle>
          <CardDescription>Exercise your rights under GDPR and data protection laws</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="outline" className="w-full justify-start bg-transparent">
            <Eye className="h-4 w-4 mr-2" />
            View My Data
            <span className="ml-auto text-xs text-muted-foreground">Article 15 - Right to Access</span>
          </Button>
          <Button variant="outline" className="w-full justify-start bg-transparent">
            <Download className="h-4 w-4 mr-2" />
            Export My Data
            <span className="ml-auto text-xs text-muted-foreground">Article 20 - Data Portability</span>
          </Button>
          <Button variant="outline" className="w-full justify-start bg-transparent">
            <FileText className="h-4 w-4 mr-2" />
            View Audit Logs
            <span className="ml-auto text-xs text-muted-foreground">See who accessed your data</span>
          </Button>
          <Button variant="outline" className="w-full justify-start text-destructive bg-transparent">
            <Trash2 className="h-4 w-4 mr-2" />
            Request Data Deletion
            <span className="ml-auto text-xs text-muted-foreground">Article 17 - Right to Erasure</span>
          </Button>
        </CardContent>
      </Card>

      {/* Data Retention */}
      <Card>
        <CardHeader>
          <CardTitle>Data Retention Policies</CardTitle>
          <CardDescription>How long we keep your data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-2 border-b">
              <span>Audit Logs</span>
              <span className="text-muted-foreground">12 months</span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span>Support Tickets</span>
              <span className="text-muted-foreground">24 months after closure</span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span>Performance Metrics</span>
              <span className="text-muted-foreground">12 months (aggregated)</span>
            </div>
            <div className="flex justify-between py-2">
              <span>Error Logs</span>
              <span className="text-muted-foreground">90 days</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
