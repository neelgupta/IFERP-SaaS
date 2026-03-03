"use client"

import type React from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { useState } from "react"
import {
  Download,
  Users,
  Target,
  Calendar,
  TrendingUp,
  ArrowUpRight,
  BookOpen,
  Award,
  Globe,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  MapPin,
} from "lucide-react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts"

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState("30")
  const [activeTab, setActiveTab] = useState("overview")

  // Mock data - in production, this would come from API
  const currentPlan = "EXCEL"
  const annualInvestment = 999

  const stats = {
    totalFaculty: 52,
    facultyTrend: 8.3,
    sdgResearch: 42,
    sdgTrend: 28.5,
    conferenceRegistrations: 35,
    conferenceTrend: 15.2,
    engagementRate: 78,
    engagementTrend: 5.1,
  }

  const roiData = {
    annualInvestment: annualInvestment,
    benefitsValue: 3450,
    breakdown: {
      conferenceRegistrations: 1200,
      facultyDevelopment: 850,
      publicationDiscounts: 900,
      primeMemberships: 500,
    },
  }

  const netSavings = roiData.benefitsValue - roiData.annualInvestment
  const roiPercentage = Math.round((netSavings / roiData.annualInvestment) * 100)

  // Chart data
  const facultyGrowthData = [
    { month: "Jul", count: 12 },
    { month: "Aug", count: 18 },
    { month: "Sep", count: 25 },
    { month: "Oct", count: 32 },
    { month: "Nov", count: 40 },
    { month: "Dec", count: 48 },
    { month: "Jan", count: 52 },
  ]

  const departmentData = [
    { name: "Engineering", value: 35, color: "#10b981" },
    { name: "Sciences", value: 25, color: "#3b82f6" },
    { name: "Business", value: 20, color: "#f59e0b" },
    { name: "Arts", value: 12, color: "#ef4444" },
    { name: "Others", value: 8, color: "#8b5cf6" },
  ]

  const benefitsUtilizationData = [
    { name: "Prime Memberships", available: 20, used: 8 },
    { name: "Conferences", available: 10, used: 3 },
    { name: "Faculty Dev", available: 10, used: 5 },
    { name: "Research Collab", available: 5, used: 1 },
    { name: "Publications", available: 20, used: 15 },
  ]

  const sdgData = [
    { goal: "SDG 4", name: "Quality Education", projects: 18, color: "#c5192d" },
    { goal: "SDG 9", name: "Industry & Innovation", projects: 14, color: "#f36d25" },
    { goal: "SDG 17", name: "Partnerships", projects: 12, color: "#19486a" },
    { goal: "SDG 8", name: "Decent Work", projects: 10, color: "#a21942" },
    { goal: "SDG 3", name: "Good Health", projects: 8, color: "#4c9f38" },
    { goal: "SDG 7", name: "Clean Energy", projects: 6, color: "#fcc30b" },
    { goal: "SDG 13", name: "Climate Action", projects: 5, color: "#3f7e44" },
    { goal: "SDG 5", name: "Gender Equality", projects: 4, color: "#ff3a21" },
  ]

  const sdgTrendData = [
    { month: "Jul", projects: 5 },
    { month: "Aug", projects: 8 },
    { month: "Sep", projects: 12 },
    { month: "Oct", projects: 18 },
    { month: "Nov", projects: 28 },
    { month: "Dec", projects: 35 },
    { month: "Jan", projects: 42 },
  ]

  const topSDGContributors = [
    { name: "Dr. Sarah Johnson", department: "Engineering", projects: 8, sdgs: ["SDG 9", "SDG 4"] },
    { name: "Prof. Michael Chen", department: "Sciences", projects: 6, sdgs: ["SDG 3", "SDG 13"] },
    { name: "Dr. Emily Davis", department: "Business", projects: 5, sdgs: ["SDG 8", "SDG 17"] },
    { name: "Dr. James Wilson", department: "Engineering", projects: 4, sdgs: ["SDG 7", "SDG 9"] },
  ]

  const facultyActivityData = [
    { month: "Jul", publications: 3, conferences: 2, workshops: 4 },
    { month: "Aug", publications: 5, conferences: 3, workshops: 6 },
    { month: "Sep", publications: 4, conferences: 5, workshops: 5 },
    { month: "Oct", publications: 7, conferences: 4, workshops: 8 },
    { month: "Nov", publications: 6, conferences: 6, workshops: 7 },
    { month: "Dec", publications: 8, conferences: 5, workshops: 9 },
    { month: "Jan", publications: 10, conferences: 7, workshops: 10 },
  ]

  const departmentActivityData = [
    { department: "Engineering", score: 92 },
    { department: "Sciences", score: 85 },
    { department: "Business", score: 78 },
    { department: "Arts", score: 65 },
    { department: "Medicine", score: 88 },
  ]

  const topPerformers = [
    { name: "Dr. Sarah Johnson", publications: 12, conferences: 8, workshops: 5, score: 95 },
    { name: "Prof. Michael Chen", publications: 10, conferences: 6, workshops: 7, score: 88 },
    { name: "Dr. Emily Davis", publications: 8, conferences: 9, workshops: 4, score: 85 },
    { name: "Dr. James Wilson", publications: 7, conferences: 5, workshops: 8, score: 82 },
    { name: "Prof. Lisa Brown", publications: 6, conferences: 7, workshops: 6, score: 78 },
  ]

  const benefitsDetailData = [
    { name: "Prime Memberships", total: 20, used: 8, expiringSoon: 2 },
    { name: "Conference Discounts", total: 10, used: 3, expiringSoon: 0 },
    { name: "Faculty Development", total: 10, used: 5, expiringSoon: 1 },
    { name: "Research Collaboration", total: 5, used: 1, expiringSoon: 0 },
    { name: "Publications", total: 20, used: 15, expiringSoon: 3 },
    { name: "Plagiarism Checks", total: 15, used: 8, expiringSoon: 0 },
  ]

  const benefitsByDepartment = [
    { name: "Engineering", value: 35, color: "#3b82f6" },
    { name: "Sciences", value: 28, color: "#10b981" },
    { name: "Business", value: 20, color: "#f59e0b" },
    { name: "Arts", value: 10, color: "#ef4444" },
    { name: "Others", value: 7, color: "#8b5cf6" },
  ]

  const usageTrendData = [
    { month: "Jul", usage: 15 },
    { month: "Aug", usage: 22 },
    { month: "Sep", usage: 28 },
    { month: "Oct", usage: 35 },
    { month: "Nov", usage: 42 },
    { month: "Dec", usage: 48 },
    { month: "Jan", usage: 55 },
  ]

  const conferenceStats = {
    registered: 35,
    attended: 28,
    papersPresented: 18,
    upcoming: 7,
  }

  const conferenceTypeData = [
    { name: "International", value: 45, color: "#3b82f6" },
    { name: "National", value: 35, color: "#10b981" },
    { name: "Regional", value: 20, color: "#f59e0b" },
  ]

  const upcomingConferences = [
    {
      name: "International AI Conference 2025",
      date: "Feb 15-17, 2025",
      location: "Singapore",
      registeredFaculty: 5,
      type: "International",
    },
    {
      name: "National Research Symposium",
      date: "Mar 5-6, 2025",
      location: "New Delhi",
      registeredFaculty: 8,
      type: "National",
    },
    {
      name: "Regional Tech Summit",
      date: "Mar 20, 2025",
      location: "Bangalore",
      registeredFaculty: 3,
      type: "Regional",
    },
  ]

  const pastConferences = [
    {
      name: "Global Education Forum 2024",
      date: "Dec 10-12, 2024",
      papers: 4,
      attendees: 6,
      savings: 450,
    },
    {
      name: "Tech Innovation Summit",
      date: "Nov 22-24, 2024",
      papers: 3,
      attendees: 5,
      savings: 380,
    },
    {
      name: "Academic Excellence Conference",
      date: "Oct 15-16, 2024",
      papers: 2,
      attendees: 4,
      savings: 290,
    },
  ]

  const conferenceTrendData = [
    { month: "Jul", registrations: 2 },
    { month: "Aug", registrations: 4 },
    { month: "Sep", registrations: 6 },
    { month: "Oct", registrations: 5 },
    { month: "Nov", registrations: 8 },
    { month: "Dec", registrations: 6 },
    { month: "Jan", registrations: 4 },
  ]

  // Stat card component
  const StatCard = ({
    title,
    value,
    trend,
    icon: Icon,
    iconBg,
    iconColor,
    suffix = "",
  }: {
    title: string
    value: number
    trend: number
    icon: React.ElementType
    iconBg: string
    iconColor: string
    suffix?: string
  }) => (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold">
              {value}
              {suffix}
            </p>
            <div className="flex items-center gap-1 text-sm">
              <ArrowUpRight className="h-3 w-3 text-emerald-600" />
              <span className="text-emerald-600">+{trend}%</span>
              <span className="text-muted-foreground">vs last period</span>
            </div>
          </div>
          <div className={`p-3 rounded-xl ${iconBg}`}>
            <Icon className={`h-5 w-5 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Analytics & Reports</h1>
          <p className="text-muted-foreground">Track your partnership performance and usage</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="365">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Button>
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Faculty"
          value={stats.totalFaculty}
          trend={stats.facultyTrend}
          icon={Users}
          iconBg="bg-rose-50"
          iconColor="text-rose-600"
        />
        <StatCard
          title="SDG-Aligned Research"
          value={stats.sdgResearch}
          trend={stats.sdgTrend}
          icon={Target}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <StatCard
          title="Conference Registrations"
          value={stats.conferenceRegistrations}
          trend={stats.conferenceTrend}
          icon={Calendar}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
        <StatCard
          title="Engagement Rate"
          value={stats.engagementRate}
          trend={stats.engagementTrend}
          icon={TrendingUp}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
          suffix="%"
        />
      </div>

      {/* Partnership ROI Card */}
      <Card className="bg-gradient-to-r from-zinc-900 to-zinc-800 text-white border-0">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold">Partnership ROI</h3>
              <p className="text-zinc-400 text-sm">
                Return on investment from your Campus {currentPlan.charAt(0) + currentPlan.slice(1).toLowerCase()} plan
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <p className="text-zinc-400 text-sm">Annual Investment</p>
                <p className="text-2xl font-bold">${roiData.annualInvestment.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-sm">Benefits Value</p>
                <p className="text-2xl font-bold text-emerald-400">${roiData.benefitsValue.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-sm">Net Savings</p>
                <p className="text-2xl font-bold text-emerald-400">${netSavings.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-sm">ROI</p>
                <p className="text-2xl font-bold text-emerald-400">{roiPercentage}%</p>
              </div>
            </div>
            <div className="pt-2 border-t border-zinc-700">
              <p className="text-sm text-zinc-400">
                <span className="font-medium text-white">Breakdown:</span> Conference registrations ($
                {roiData.breakdown.conferenceRegistrations.toLocaleString()}), Faculty development programs ($
                {roiData.breakdown.facultyDevelopment.toLocaleString()}), Publication discounts ($
                {roiData.breakdown.publicationDiscounts.toLocaleString()}), Prime memberships ($
                {roiData.breakdown.primeMemberships.toLocaleString()})
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tab Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sdg-impact">SDG Impact</TabsTrigger>
          <TabsTrigger value="faculty-activity">Faculty Activity</TabsTrigger>
          <TabsTrigger value="benefits-usage">Benefits Usage</TabsTrigger>
          <TabsTrigger value="conferences">Conferences</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Charts Row */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Faculty Growth Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Faculty Growth</CardTitle>
                <CardDescription>Number of faculty members over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={facultyGrowthData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" stroke="#888" fontSize={12} />
                      <YAxis stroke="#888" fontSize={12} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={{ fill: "#3b82f6", strokeWidth: 2 }}
                        name="Faculty Count"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Faculty by Department Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Faculty by Department</CardTitle>
                <CardDescription>Distribution across departments</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={departmentData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {departmentData.map((entry, index) => (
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

          {/* Benefits Utilization Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Benefits Utilization</CardTitle>
              <CardDescription>Track how you&apos;re using your partnership benefits</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={benefitsUtilizationData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" stroke="#888" fontSize={12} />
                    <YAxis stroke="#888" fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="available" fill="#e5e7eb" name="Total Available" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="used" fill="#3b82f6" name="Used" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sdg-impact" className="space-y-6 mt-6">
          {/* SDG Summary Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">SDGs Addressed</p>
                    <p className="text-3xl font-bold">8</p>
                    <p className="text-xs text-muted-foreground">out of 17 goals</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50">
                    <Target className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Research Projects</p>
                    <p className="text-3xl font-bold">77</p>
                    <div className="flex items-center gap-1 text-sm">
                      <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      <span className="text-emerald-600">+12</span>
                      <span className="text-muted-foreground">this month</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Contributing Faculty</p>
                    <p className="text-3xl font-bold">32</p>
                    <p className="text-xs text-muted-foreground">61% of total faculty</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50">
                    <Users className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Impact Score</p>
                    <p className="text-3xl font-bold">87%</p>
                    <div className="flex items-center gap-1 text-sm">
                      <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      <span className="text-emerald-600">+5%</span>
                      <span className="text-muted-foreground">vs last period</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-50">
                    <Award className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* SDG Charts */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* SDG Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>SDG Distribution</CardTitle>
                <CardDescription>Projects aligned with each Sustainable Development Goal</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sdgData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis type="number" stroke="#888" fontSize={12} />
                      <YAxis dataKey="goal" type="category" stroke="#888" fontSize={12} width={50} />
                      <Tooltip formatter={(value, name, props) => [`${value} projects`, props.payload.name]} />
                      <Bar dataKey="projects" radius={[0, 4, 4, 0]}>
                        {sdgData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* SDG Growth Trend */}
            <Card>
              <CardHeader>
                <CardTitle>SDG-Aligned Research Growth</CardTitle>
                <CardDescription>Cumulative SDG research projects over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={sdgTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" stroke="#888" fontSize={12} />
                      <YAxis stroke="#888" fontSize={12} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="projects"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={{ fill: "#10b981", strokeWidth: 2 }}
                        name="SDG Projects"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top SDG Contributors */}
          <Card>
            <CardHeader>
              <CardTitle>Top SDG Contributors</CardTitle>
              <CardDescription>Faculty members with most SDG-aligned research</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topSDGContributors.map((contributor, index) => (
                  <div key={index} className="flex items-center justify-between p-4 rounded-lg border">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium">{contributor.name}</p>
                        <p className="text-sm text-muted-foreground">{contributor.department}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex gap-1">
                        {contributor.sdgs.map((sdg, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">
                            {sdg}
                          </Badge>
                        ))}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{contributor.projects}</p>
                        <p className="text-xs text-muted-foreground">projects</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="faculty-activity" className="space-y-6 mt-6">
          {/* Activity Summary Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active Faculty</p>
                    <p className="text-3xl font-bold">48</p>
                    <p className="text-xs text-muted-foreground">92% participation rate</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Publications</p>
                    <p className="text-3xl font-bold">43</p>
                    <div className="flex items-center gap-1 text-sm">
                      <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      <span className="text-emerald-600">+10</span>
                      <span className="text-muted-foreground">this month</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50">
                    <FileText className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Conference Presentations</p>
                    <p className="text-3xl font-bold">32</p>
                    <div className="flex items-center gap-1 text-sm">
                      <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      <span className="text-emerald-600">+7</span>
                      <span className="text-muted-foreground">this month</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50">
                    <Calendar className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Workshops Attended</p>
                    <p className="text-3xl font-bold">49</p>
                    <div className="flex items-center gap-1 text-sm">
                      <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      <span className="text-emerald-600">+10</span>
                      <span className="text-muted-foreground">this month</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-50">
                    <BookOpen className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Activity Charts */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Activity Timeline */}
            <Card>
              <CardHeader>
                <CardTitle>Activity Timeline</CardTitle>
                <CardDescription>Faculty activities over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={facultyActivityData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" stroke="#888" fontSize={12} />
                      <YAxis stroke="#888" fontSize={12} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="publications"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        name="Publications"
                      />
                      <Line type="monotone" dataKey="conferences" stroke="#10b981" strokeWidth={2} name="Conferences" />
                      <Line type="monotone" dataKey="workshops" stroke="#f59e0b" strokeWidth={2} name="Workshops" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Department Comparison */}
            <Card>
              <CardHeader>
                <CardTitle>Department Activity Score</CardTitle>
                <CardDescription>Activity levels by department</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={departmentActivityData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="department" stroke="#888" fontSize={12} />
                      <YAxis stroke="#888" fontSize={12} domain={[0, 100]} />
                      <Tooltip />
                      <Bar dataKey="score" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Activity Score" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Performers */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performers</CardTitle>
              <CardDescription>Most active faculty members</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 font-medium">Rank</th>
                      <th className="text-left py-3 px-4 font-medium">Faculty Member</th>
                      <th className="text-center py-3 px-4 font-medium">Publications</th>
                      <th className="text-center py-3 px-4 font-medium">Conferences</th>
                      <th className="text-center py-3 px-4 font-medium">Workshops</th>
                      <th className="text-center py-3 px-4 font-medium">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topPerformers.map((performer, index) => (
                      <tr key={index} className="border-b last:border-0">
                        <td className="py-3 px-4">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm">
                            {index + 1}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-medium">{performer.name}</td>
                        <td className="py-3 px-4 text-center">{performer.publications}</td>
                        <td className="py-3 px-4 text-center">{performer.conferences}</td>
                        <td className="py-3 px-4 text-center">{performer.workshops}</td>
                        <td className="py-3 px-4 text-center">
                          <Badge variant={performer.score >= 85 ? "default" : "secondary"}>{performer.score}%</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="benefits-usage" className="space-y-6 mt-6">
          {/* Usage Summary Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Benefits</p>
                    <p className="text-3xl font-bold">80</p>
                    <p className="text-xs text-muted-foreground">Campus Excel tier</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50">
                    <Award className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Used</p>
                    <p className="text-3xl font-bold">40</p>
                    <Progress value={50} className="mt-2 h-2" />
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50">
                    <CheckCircle className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Remaining</p>
                    <p className="text-3xl font-bold">40</p>
                    <p className="text-xs text-muted-foreground">Available to claim</p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50">
                    <Clock className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Utilization Rate</p>
                    <p className="text-3xl font-bold">50%</p>
                    <div className="flex items-center gap-1 text-sm">
                      <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      <span className="text-emerald-600">+8%</span>
                      <span className="text-muted-foreground">vs last month</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-50">
                    <TrendingUp className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Expiring Soon Alert */}
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <AlertCircle className="h-6 w-6 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-800">6 benefits expiring soon</p>
                  <p className="text-sm text-amber-700">
                    You have benefits expiring within the next 30 days. Use them before they expire!
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="ml-auto border-amber-300 text-amber-700 hover:bg-amber-100 bg-transparent"
                >
                  View Details
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Usage Charts */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Usage Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Usage Trend</CardTitle>
                <CardDescription>Cumulative benefit usage over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={usageTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" stroke="#888" fontSize={12} />
                      <YAxis stroke="#888" fontSize={12} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="usage"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={{ fill: "#3b82f6", strokeWidth: 2 }}
                        name="Benefits Used"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Usage by Department */}
            <Card>
              <CardHeader>
                <CardTitle>Usage by Department</CardTitle>
                <CardDescription>Which departments use most benefits</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={benefitsByDepartment}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {benefitsByDepartment.map((entry, index) => (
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

          {/* Benefits Breakdown Table */}
          <Card>
            <CardHeader>
              <CardTitle>Benefits Breakdown</CardTitle>
              <CardDescription>Detailed usage by benefit category</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {benefitsDetailData.map((benefit, index) => (
                  <div key={index} className="p-4 rounded-lg border">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium">{benefit.name}</p>
                      <div className="flex items-center gap-2">
                        {benefit.expiringSoon > 0 && (
                          <Badge variant="outline" className="text-amber-600 border-amber-300">
                            {benefit.expiringSoon} expiring
                          </Badge>
                        )}
                        <span className="text-sm font-medium">
                          {benefit.used} / {benefit.total}
                        </span>
                      </div>
                    </div>
                    <Progress value={(benefit.used / benefit.total) * 100} className="h-2" />
                    <p className="text-xs text-muted-foreground mt-1">{benefit.total - benefit.used} remaining</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conferences" className="space-y-6 mt-6">
          {/* Conference Summary Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Registered</p>
                    <p className="text-3xl font-bold">{conferenceStats.registered}</p>
                    <p className="text-xs text-muted-foreground">Total registrations</p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50">
                    <Calendar className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Attended</p>
                    <p className="text-3xl font-bold">{conferenceStats.attended}</p>
                    <p className="text-xs text-emerald-600">80% attendance rate</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50">
                    <CheckCircle className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Papers Presented</p>
                    <p className="text-3xl font-bold">{conferenceStats.papersPresented}</p>
                    <div className="flex items-center gap-1 text-sm">
                      <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                      <span className="text-emerald-600">+5</span>
                      <span className="text-muted-foreground">this quarter</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50">
                    <FileText className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Upcoming</p>
                    <p className="text-3xl font-bold">{conferenceStats.upcoming}</p>
                    <p className="text-xs text-muted-foreground">Next 3 months</p>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-50">
                    <Clock className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Savings Card */}
          <Card className="bg-gradient-to-r from-emerald-600 to-emerald-500 text-white border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-emerald-100 text-sm">Total Savings from Conference Discounts</p>
                  <p className="text-3xl font-bold">$1,120</p>
                  <p className="text-emerald-100 text-sm mt-1">
                    Saved through 5% discounted registrations on {conferenceStats.registered} conferences
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white/20">
                  <TrendingUp className="h-8 w-8 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Conference Charts */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Registration Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Registration Trend</CardTitle>
                <CardDescription>Conference registrations over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={conferenceTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" stroke="#888" fontSize={12} />
                      <YAxis stroke="#888" fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="registrations" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Registrations" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Conference Types */}
            <Card>
              <CardHeader>
                <CardTitle>Conference Types</CardTitle>
                <CardDescription>Distribution by conference level</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={conferenceTypeData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {conferenceTypeData.map((entry, index) => (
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

          {/* Upcoming Conferences */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Conferences</CardTitle>
              <CardDescription>Registered conferences in the next 3 months</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {upcomingConferences.map((conference, index) => (
                  <div key={index} className="flex items-center justify-between p-4 rounded-lg border">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-blue-50">
                        <Globe className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium">{conference.name}</p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {conference.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {conference.location}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={conference.type === "International" ? "default" : "secondary"}>
                        {conference.type}
                      </Badge>
                      <div className="text-right">
                        <p className="font-semibold">{conference.registeredFaculty}</p>
                        <p className="text-xs text-muted-foreground">faculty</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Past Conferences */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Conferences</CardTitle>
              <CardDescription>Attended conferences and participation details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 font-medium">Conference</th>
                      <th className="text-left py-3 px-4 font-medium">Date</th>
                      <th className="text-center py-3 px-4 font-medium">Papers</th>
                      <th className="text-center py-3 px-4 font-medium">Attendees</th>
                      <th className="text-right py-3 px-4 font-medium">Savings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pastConferences.map((conference, index) => (
                      <tr key={index} className="border-b last:border-0">
                        <td className="py-3 px-4 font-medium">{conference.name}</td>
                        <td className="py-3 px-4 text-muted-foreground">{conference.date}</td>
                        <td className="py-3 px-4 text-center">{conference.papers}</td>
                        <td className="py-3 px-4 text-center">{conference.attendees}</td>
                        <td className="py-3 px-4 text-right text-emerald-600 font-medium">${conference.savings}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
