"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Download,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  QrCode,
  Clock,
  UserCheck,
  UserX,
  Activity,
} from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts"

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82CA9D"]

// Mock data - would be fetched from API in production
const mockCheckInData = [
  { hour: "8 AM", checkIns: 45 },
  { hour: "9 AM", checkIns: 120 },
  { hour: "10 AM", checkIns: 85 },
  { hour: "11 AM", checkIns: 42 },
  { hour: "12 PM", checkIns: 28 },
  { hour: "1 PM", checkIns: 65 },
  { hour: "2 PM", checkIns: 38 },
  { hour: "3 PM", checkIns: 22 },
  { hour: "4 PM", checkIns: 15 },
]

const mockSessionAttendance = [
  { name: "Opening Keynote", capacity: 500, attended: 456, percentage: 91 },
  { name: "AI in Research", capacity: 200, attended: 198, percentage: 99 },
  { name: "Workshop: ML Basics", capacity: 100, attended: 87, percentage: 87 },
  { name: "Panel: Future of NLP", capacity: 300, attended: 245, percentage: 82 },
  { name: "Poster Session", capacity: 400, attended: 312, percentage: 78 },
  { name: "Closing Ceremony", capacity: 500, attended: 389, percentage: 78 },
]

const mockRegistrationTypes = [
  { type: "Regular", count: 580, color: "#0088FE" },
  { type: "Student", count: 320, color: "#00C49F" },
  { type: "Speaker", count: 85, color: "#FFBB28" },
  { type: "VIP", count: 45, color: "#FF8042" },
  { type: "Virtual", count: 217, color: "#8884D8" },
]

const mockDailyTrends = [
  { day: "Day 1", registered: 450, checkedIn: 412, sessions: 8 },
  { day: "Day 2", registered: 480, checkedIn: 445, sessions: 12 },
  { day: "Day 3", registered: 520, checkedIn: 478, sessions: 10 },
  { day: "Day 4", registered: 490, checkedIn: 456, sessions: 8 },
  { day: "Day 5", registered: 460, checkedIn: 398, sessions: 6 },
]

const mockConferenceComparison = [
  { conference: "ICML 2025", registered: 1247, checkedIn: 1112, rate: 89.2, sessions: 45 },
  { conference: "ACL 2025", registered: 892, checkedIn: 801, rate: 89.8, sessions: 32 },
  { conference: "NeurIPS 2024", registered: 1567, checkedIn: 1345, rate: 85.8, sessions: 58 },
  { conference: "IEEE 2025", registered: 678, checkedIn: 623, rate: 91.9, sessions: 24 },
]

const mockHeatmapData = [
  { day: "Mon", "8AM": 12, "9AM": 45, "10AM": 32, "11AM": 18, "12PM": 8, "1PM": 22, "2PM": 15, "3PM": 10, "4PM": 5 },
  { day: "Tue", "8AM": 25, "9AM": 78, "10AM": 45, "11AM": 28, "12PM": 12, "1PM": 35, "2PM": 22, "3PM": 15, "4PM": 8 },
  { day: "Wed", "8AM": 35, "9AM": 95, "10AM": 52, "11AM": 32, "12PM": 15, "1PM": 42, "2PM": 28, "3PM": 18, "4PM": 10 },
  { day: "Thu", "8AM": 28, "9AM": 82, "10AM": 48, "11AM": 25, "12PM": 10, "1PM": 38, "2PM": 25, "3PM": 12, "4PM": 6 },
  { day: "Fri", "8AM": 15, "9AM": 55, "10AM": 35, "11AM": 20, "12PM": 8, "1PM": 25, "2PM": 18, "3PM": 8, "4PM": 4 },
]

export function EventManagerAnalytics() {
  const [selectedConference, setSelectedConference] = useState("icml-2025")
  const [timeRange, setTimeRange] = useState("today")

  const handleExport = () => {
    // In production, this would trigger a CSV/PDF export
    console.log("Exporting analytics report...")
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Event Analytics</h1>
          <p className="text-muted-foreground">View conference statistics, attendance, and performance metrics</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={selectedConference} onValueChange={setSelectedConference}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Select conference" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="icml-2025">ICML 2025</SelectItem>
              <SelectItem value="acl-2025">ACL 2025</SelectItem>
              <SelectItem value="neurips-2024">NeurIPS 2024</SelectItem>
              <SelectItem value="ieee-2025">IEEE 2025</SelectItem>
            </SelectContent>
          </Select>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="yesterday">Yesterday</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Registrations"
          value="1,247"
          subValue="+12% from last conference"
          trend={12}
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
        />
        <StatCard
          title="Check-in Rate"
          value="89.2%"
          subValue="1,112 of 1,247 checked in"
          trend={3.5}
          icon={<UserCheck className="h-4 w-4 text-muted-foreground" />}
        />
        <StatCard
          title="Active Sessions"
          value="12"
          subValue="3 starting in next hour"
          trend={0}
          icon={<Calendar className="h-4 w-4 text-muted-foreground" />}
        />
        <StatCard
          title="No-Shows"
          value="135"
          subValue="10.8% of registered"
          trend={-2.1}
          icon={<UserX className="h-4 w-4 text-muted-foreground" />}
        />
      </div>

      {/* Real-time Stats Banner */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
        <CardContent className="py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              <span className="font-semibold text-blue-900 dark:text-blue-100">Live Stats</span>
            </div>
            <div className="flex flex-wrap gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">847</div>
                <div className="text-xs text-blue-700 dark:text-blue-300">Currently On-site</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">4</div>
                <div className="text-xs text-green-700 dark:text-green-300">Sessions In Progress</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">23</div>
                <div className="text-xs text-orange-700 dark:text-orange-300">Check-ins (Last Hour)</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">2</div>
                <div className="text-xs text-purple-700 dark:text-purple-300">QR Scanners Active</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabbed Content */}
      <Tabs defaultValue="attendance">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="checkins">Check-ins</TabsTrigger>
          <TabsTrigger value="comparison">Comparison</TabsTrigger>
        </TabsList>

        {/* Attendance Tab */}
        <TabsContent value="attendance" className="space-y-6 mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Daily Trends */}
            <Card>
              <CardHeader>
                <CardTitle>Daily Attendance Trends</CardTitle>
                <CardDescription>Registered vs Checked-in attendees by day</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={mockDailyTrends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="registered"
                        stackId="1"
                        stroke="#0088FE"
                        fill="#0088FE"
                        fillOpacity={0.3}
                        name="Registered"
                      />
                      <Area
                        type="monotone"
                        dataKey="checkedIn"
                        stackId="2"
                        stroke="#00C49F"
                        fill="#00C49F"
                        fillOpacity={0.6}
                        name="Checked In"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Registration Types */}
            <Card>
              <CardHeader>
                <CardTitle>Registration Breakdown</CardTitle>
                <CardDescription>Distribution by registration type</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={mockRegistrationTypes}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ type, percent }) => `${type} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="count"
                        nameKey="type"
                      >
                        {mockRegistrationTypes.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Geographic Distribution placeholder */}
          <Card>
            <CardHeader>
              <CardTitle>Attendee Locations</CardTitle>
              <CardDescription>Geographic distribution of registered attendees</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-5">
                {[
                  { country: "United States", count: 342, percentage: 27.4 },
                  { country: "United Kingdom", count: 156, percentage: 12.5 },
                  { country: "Germany", count: 134, percentage: 10.7 },
                  { country: "India", count: 128, percentage: 10.3 },
                  { country: "China", count: 112, percentage: 9.0 },
                ].map((item) => (
                  <div key={item.country} className="text-center p-4 rounded-lg bg-muted/50">
                    <div className="text-2xl font-bold">{item.count}</div>
                    <div className="text-sm text-muted-foreground">{item.country}</div>
                    <div className="text-xs text-muted-foreground">{item.percentage}%</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sessions Tab */}
        <TabsContent value="sessions" className="space-y-6 mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Session Attendance */}
            <Card>
              <CardHeader>
                <CardTitle>Session Attendance</CardTitle>
                <CardDescription>Attendance rate by session</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mockSessionAttendance} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} unit="%" />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => `${value}%`} />
                      <Bar dataKey="percentage" fill="#0088FE" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Session Details */}
            <Card>
              <CardHeader>
                <CardTitle>Session Details</CardTitle>
                <CardDescription>Capacity vs actual attendance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockSessionAttendance.slice(0, 5).map((session) => (
                    <div key={session.name} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium truncate max-w-[200px]">{session.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">
                            {session.attended}/{session.capacity}
                          </span>
                          <Badge
                            variant={
                              session.percentage >= 90 ? "default" : session.percentage >= 70 ? "secondary" : "outline"
                            }
                          >
                            {session.percentage}%
                          </Badge>
                        </div>
                      </div>
                      <Progress value={session.percentage} className="h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Popular Time Slots */}
          <Card>
            <CardHeader>
              <CardTitle>Popular Time Slots</CardTitle>
              <CardDescription>Session attendance by time of day</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { time: "9:00 AM", attendance: 456 },
                      { time: "10:30 AM", attendance: 389 },
                      { time: "1:00 PM", attendance: 312 },
                      { time: "2:30 PM", attendance: 278 },
                      { time: "4:00 PM", attendance: 198 },
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="attendance" fill="#8884d8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Check-ins Tab */}
        <TabsContent value="checkins" className="space-y-6 mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Hourly Check-ins */}
            <Card>
              <CardHeader>
                <CardTitle>Hourly Check-in Trends</CardTitle>
                <CardDescription>Number of check-ins throughout the day</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={mockCheckInData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="hour" />
                      <YAxis />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="checkIns"
                        stroke="#0088FE"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                        name="Check-ins"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Check-in Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Check-in Statistics</CardTitle>
                <CardDescription>Detailed check-in metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 grid-cols-2">
                  <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                    <div className="flex items-center gap-2 mb-2">
                      <UserCheck className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium text-green-800 dark:text-green-200">Checked In</span>
                    </div>
                    <div className="text-3xl font-bold text-green-700 dark:text-green-300">1,112</div>
                    <div className="text-sm text-green-600 dark:text-green-400">89.2% of registered</div>
                  </div>
                  <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800">
                    <div className="flex items-center gap-2 mb-2">
                      <UserX className="h-4 w-4 text-red-600" />
                      <span className="text-sm font-medium text-red-800 dark:text-red-200">No-Shows</span>
                    </div>
                    <div className="text-3xl font-bold text-red-700 dark:text-red-300">135</div>
                    <div className="text-sm text-red-600 dark:text-red-400">10.8% of registered</div>
                  </div>
                  <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-800 dark:text-blue-200">Peak Time</span>
                    </div>
                    <div className="text-3xl font-bold text-blue-700 dark:text-blue-300">9 AM</div>
                    <div className="text-sm text-blue-600 dark:text-blue-400">120 check-ins</div>
                  </div>
                  <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
                    <div className="flex items-center gap-2 mb-2">
                      <QrCode className="h-4 w-4 text-purple-600" />
                      <span className="text-sm font-medium text-purple-800 dark:text-purple-200">Avg. Scan Time</span>
                    </div>
                    <div className="text-3xl font-bold text-purple-700 dark:text-purple-300">1.2s</div>
                    <div className="text-sm text-purple-600 dark:text-purple-400">Per attendee</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Check-in Heatmap */}
          <Card>
            <CardHeader>
              <CardTitle>Check-in Heatmap</CardTitle>
              <CardDescription>Peak check-in times throughout the conference</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-left p-2 text-sm font-medium">Day</th>
                      {["8AM", "9AM", "10AM", "11AM", "12PM", "1PM", "2PM", "3PM", "4PM"].map((hour) => (
                        <th key={hour} className="p-2 text-sm font-medium text-center">
                          {hour}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {mockHeatmapData.map((row) => (
                      <tr key={row.day}>
                        <td className="p-2 text-sm font-medium">{row.day}</td>
                        {["8AM", "9AM", "10AM", "11AM", "12PM", "1PM", "2PM", "3PM", "4PM"].map((hour) => {
                          const value = row[hour as keyof typeof row] as number
                          const intensity = Math.min(value / 100, 1)
                          return (
                            <td key={hour} className="p-1">
                              <div
                                className="w-full h-8 rounded flex items-center justify-center text-xs font-medium"
                                style={{
                                  backgroundColor: `rgba(0, 136, 254, ${intensity})`,
                                  color: intensity > 0.5 ? "white" : "inherit",
                                }}
                              >
                                {value}
                              </div>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Conference Comparison Tab */}
        <TabsContent value="comparison" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Conference Comparison</CardTitle>
              <CardDescription>Compare metrics across multiple conferences</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3 font-medium">Conference</th>
                      <th className="text-right p-3 font-medium">Registered</th>
                      <th className="text-right p-3 font-medium">Checked In</th>
                      <th className="text-right p-3 font-medium">Rate</th>
                      <th className="text-right p-3 font-medium">Sessions</th>
                      <th className="text-right p-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockConferenceComparison.map((conf) => (
                      <tr key={conf.conference} className="border-b hover:bg-muted/50">
                        <td className="p-3 font-medium">{conf.conference}</td>
                        <td className="text-right p-3">{conf.registered.toLocaleString()}</td>
                        <td className="text-right p-3">{conf.checkedIn.toLocaleString()}</td>
                        <td className="text-right p-3">
                          <Badge variant={conf.rate >= 90 ? "default" : conf.rate >= 85 ? "secondary" : "outline"}>
                            {conf.rate}%
                          </Badge>
                        </td>
                        <td className="text-right p-3">{conf.sessions}</td>
                        <td className="text-right p-3">
                          <Badge variant={conf.conference.includes("2025") ? "default" : "secondary"}>
                            {conf.conference.includes("2025") ? "Active" : "Completed"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Comparison Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Registration Comparison</CardTitle>
                <CardDescription>Total registrations by conference</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mockConferenceComparison}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="conference" tick={{ fontSize: 11 }} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="registered" fill="#0088FE" name="Registered" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="checkedIn" fill="#00C49F" name="Checked In" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Check-in Rate Comparison</CardTitle>
                <CardDescription>Attendance rate percentage by conference</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mockConferenceComparison}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="conference" tick={{ fontSize: 11 }} />
                      <YAxis domain={[80, 100]} unit="%" />
                      <Tooltip formatter={(value) => `${value}%`} />
                      <Bar dataKey="rate" fill="#8884d8" name="Check-in Rate" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StatCard({
  title,
  value,
  subValue,
  trend,
  icon,
}: {
  title: string
  value: string | number
  subValue: string
  trend: number
  icon?: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-muted-foreground">{subValue}</span>
          {trend !== 0 && (
            <span className={`flex items-center text-xs ${trend > 0 ? "text-green-600" : "text-red-600"}`}>
              {trend > 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
              {Math.abs(trend)}%
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
