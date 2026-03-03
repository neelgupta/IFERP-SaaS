export const mockAnalyticsData = {
  submissionStats: {
    total: 247,
    thisMonth: 89,
    lastMonth: 78,
    trend: 12, // 12% increase
  },
  acceptanceRate: {
    current: 32,
    previous: 34,
    trend: -2,
  },
  reviewStats: {
    avgTime: 8.5,
    completionRate: 57,
    overdueCount: 23,
  },
  revenueStats: {
    total: 45780,
    thisMonth: 12450,
    trend: 15,
  },
  submissionsByType: [
    { type: "Full Paper", count: 145 },
    { type: "Short Paper", count: 62 },
    { type: "Poster", count: 28 },
    { type: "Workshop", count: 12 },
  ],
  submissionsByTrack: [
    { track: "Machine Learning", count: 67 },
    { track: "Natural Language Processing", count: 54 },
    { track: "Computer Vision", count: 45 },
    { track: "Robotics", count: 38 },
    { track: "Theory", count: 28 },
    { track: "Systems", count: 15 },
  ],
  monthlySubmissions: [
    { month: "Jul", submissions: 15, accepted: 5 },
    { month: "Aug", submissions: 23, accepted: 7 },
    { month: "Sep", submissions: 31, accepted: 10 },
    { month: "Oct", submissions: 45, accepted: 14 },
    { month: "Nov", submissions: 67, accepted: 22 },
    { month: "Dec", submissions: 66, accepted: 21 },
  ],
  reviewerPerformance: [
    { name: "Dr. Emily Chen", completed: 15, avgScore: 4.2 },
    { name: "Prof. Michael Roberts", completed: 14, avgScore: 3.8 },
    { name: "Dr. Sarah Johnson", completed: 12, avgScore: 4.5 },
    { name: "Prof. David Lee", completed: 11, avgScore: 3.9 },
    { name: "Dr. Maria Garcia", completed: 10, avgScore: 4.1 },
    { name: "Prof. James Wilson", completed: 9, avgScore: 3.7 },
    { name: "Dr. Lisa Brown", completed: 8, avgScore: 4.3 },
    { name: "Prof. Robert Taylor", completed: 8, avgScore: 4.0 },
    { name: "Dr. Jennifer Davis", completed: 7, avgScore: 3.8 },
    { name: "Prof. Thomas Anderson", completed: 6, avgScore: 4.4 },
  ],
}
