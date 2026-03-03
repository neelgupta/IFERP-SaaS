export const mockReviewers = [
  {
    id: "reviewer-1",
    firstName: "Sarah",
    lastName: "Johnson",
    email: "sarah.johnson@university.edu",
    reviewerProfile: {
      expertise: ["Machine Learning", "Natural Language Processing", "Deep Learning"],
      currentWorkload: 3,
      maxAssignments: 8,
      totalReviews: 42,
      avgRating: 4.7,
      isAvailable: true,
    },
    _count: {
      reviews: 42,
    },
  },
  {
    id: "reviewer-2",
    firstName: "Michael",
    lastName: "Chen",
    email: "m.chen@research.org",
    reviewerProfile: {
      expertise: ["Computer Vision", "Robotics", "AI Ethics"],
      currentWorkload: 5,
      maxAssignments: 6,
      totalReviews: 38,
      avgRating: 4.5,
      isAvailable: true,
    },
    _count: {
      reviews: 38,
    },
  },
  {
    id: "reviewer-3",
    firstName: "Emily",
    lastName: "Rodriguez",
    email: "emily.r@techcorp.com",
    reviewerProfile: {
      expertise: ["Data Mining", "Big Data", "Cloud Computing"],
      currentWorkload: 7,
      maxAssignments: 7,
      totalReviews: 56,
      avgRating: 4.9,
      isAvailable: false,
    },
    _count: {
      reviews: 56,
    },
  },
  {
    id: "reviewer-4",
    firstName: "David",
    lastName: "Park",
    email: "d.park@institute.edu",
    reviewerProfile: {
      expertise: ["Neural Networks", "Reinforcement Learning", "Optimization"],
      currentWorkload: 2,
      maxAssignments: 10,
      totalReviews: 31,
      avgRating: 4.3,
      isAvailable: true,
    },
    _count: {
      reviews: 31,
    },
  },
  {
    id: "reviewer-5",
    firstName: "Priya",
    lastName: "Sharma",
    email: "priya.sharma@labs.com",
    reviewerProfile: {
      expertise: ["Bioinformatics", "Medical AI", "Healthcare Technology"],
      currentWorkload: 4,
      maxAssignments: 8,
      totalReviews: 28,
      avgRating: 4.6,
      isAvailable: true,
    },
    _count: {
      reviews: 28,
    },
  },
]

export const mockInvitations = [
  {
    id: "inv-1",
    email: "alex.thompson@university.edu",
    status: "PENDING",
    createdAt: "2025-02-01T10:00:00Z",
    expiresAt: "2025-02-15T10:00:00Z",
  },
  {
    id: "inv-2",
    email: "jane.wilson@research.org",
    status: "ACCEPTED",
    createdAt: "2025-01-28T14:30:00Z",
    expiresAt: "2025-02-11T14:30:00Z",
  },
  {
    id: "inv-3",
    email: "robert.miller@tech.com",
    status: "DECLINED",
    createdAt: "2025-01-25T09:15:00Z",
    expiresAt: "2025-02-08T09:15:00Z",
  },
]
