"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Trophy, Award, Target, Star } from "lucide-react"
import { Progress } from "@/components/ui/progress"

interface Achievement {
  id: string
  title: string
  description: string
  icon: string
  category: "ACADEMIC" | "ATTENDANCE" | "PARTICIPATION" | "MILESTONE"
  earnedDate?: string
  progress?: number
  target?: number
  unlocked: boolean
}

export default function AchievementsPage() {
  const achievements: Achievement[] = [
    {
      id: "1",
      title: "Perfect Attendance",
      description: "Attended all classes for a full semester",
      icon: "🎯",
      category: "ATTENDANCE",
      earnedDate: "2024-12-15",
      unlocked: true,
    },
    {
      id: "2",
      title: "Assignment Master",
      description: "Submitted all assignments on time",
      icon: "📚",
      category: "ACADEMIC",
      earnedDate: "2024-12-20",
      unlocked: true,
    },
    {
      id: "3",
      title: "Quick Learner",
      description: "Scored A grade in 3 consecutive courses",
      icon: "⚡",
      category: "ACADEMIC",
      earnedDate: "2025-01-05",
      unlocked: true,
    },
    {
      id: "4",
      title: "Team Player",
      description: "Participated in 10 group projects",
      icon: "🤝",
      category: "PARTICIPATION",
      progress: 7,
      target: 10,
      unlocked: false,
    },
    {
      id: "5",
      title: "Research Enthusiast",
      description: "Published 1 research paper",
      icon: "🔬",
      category: "MILESTONE",
      progress: 0,
      target: 1,
      unlocked: false,
    },
    {
      id: "6",
      title: "Course Champion",
      description: "Complete 10 courses with A grade",
      icon: "🏆",
      category: "ACADEMIC",
      progress: 6,
      target: 10,
      unlocked: false,
    },
  ]

  const stats = {
    total: achievements.filter((a) => a.unlocked).length,
    academic: achievements.filter((a) => a.category === "ACADEMIC" && a.unlocked).length,
    attendance: achievements.filter((a) => a.category === "ATTENDANCE" && a.unlocked).length,
    participation: achievements.filter((a) => a.category === "PARTICIPATION" && a.unlocked).length,
  }

  const getCategoryColor = (category: Achievement["category"]) => {
    const colors = {
      ACADEMIC: "bg-blue-100 text-blue-700 border-blue-300",
      ATTENDANCE: "bg-green-100 text-green-700 border-green-300",
      PARTICIPATION: "bg-purple-100 text-purple-700 border-purple-300",
      MILESTONE: "bg-orange-100 text-orange-700 border-orange-300",
    }
    return colors[category]
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Achievements</h1>
        <p className="text-muted-foreground">Track your badges and milestones</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Achievements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-600" />
              <div className="text-2xl font-bold">{stats.total}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Academic</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold">{stats.academic}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold">{stats.attendance}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Participation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-purple-600" />
              <div className="text-2xl font-bold">{stats.participation}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {achievements.map((achievement) => (
          <Card
            key={achievement.id}
            className={`hover:shadow-md transition-shadow ${!achievement.unlocked ? "opacity-60" : ""}`}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-4xl">{achievement.icon}</div>
                  <div>
                    <CardTitle className="text-lg">{achievement.title}</CardTitle>
                    <CardDescription className="mt-1">{achievement.description}</CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Badge className={getCategoryColor(achievement.category)}>{achievement.category}</Badge>

              {achievement.unlocked ? (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <Trophy className="h-4 w-4" />
                  <span>
                    Unlocked {achievement.earnedDate && new Date(achievement.earnedDate).toLocaleDateString()}
                  </span>
                </div>
              ) : achievement.progress !== undefined && achievement.target !== undefined ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">
                      {achievement.progress}/{achievement.target}
                    </span>
                  </div>
                  <Progress value={(achievement.progress / achievement.target) * 100} className="h-2" />
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">🔒 Locked</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
