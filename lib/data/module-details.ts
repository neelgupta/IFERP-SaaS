export interface ModuleDetail {
  id: string
  name: string
  slug: string
  description: string
  longDescription: string
  price: number | null
  pricingModel: "INCLUDED" | "ADDON" | "COMING_SOON"
  isActive: boolean
  status: "PRODUCTION" | "COMING_SOON" | "PLANNING"
  requiredModules: string[]
  features: string[]
  screenshots: string[]
  videoUrl?: string
  useCases: string[]
  targetAudience: string
  requirements: string[]
  faqs: Array<{ question: string; answer: string }>
  testimonials: Array<{ quote: string; author: string; role: string; organization: string }>
  roadmap?: string[]
  featureCategories?: Array<{ category: string; features: Array<{ name: string; description: string }> }>
}

export const MODULE_DETAILS: ModuleDetail[] = [
  {
    id: "module-cms",
    name: "Conference Management System",
    slug: "conference-management",
    description:
      "Complete conference management platform with submissions, reviews, sessions, certificates, and plagiarism detection",
    longDescription:
      "The Conference Management System is the core module of our platform, providing a comprehensive solution for academic and professional conference organization. It handles the entire conference lifecycle from initial setup through paper submissions, peer review, session scheduling, attendee registration, and post-conference activities including certificate generation and attendance tracking.",
    price: 0,
    pricingModel: "INCLUDED",
    isActive: true,
    status: "PRODUCTION",
    requiredModules: [],
    features: [
      "Conference creation and management",
      "Paper submission workflow",
      "Peer review management",
      "Session scheduling and virtual events",
      "Certificate generation and QR verification",
      "Plagiarism detection",
      "Email template customization",
      "Payment gateway integration",
      "Registration management",
    ],
    screenshots: ["/conference-dashboard.jpg", "/paper-submission-form.jpg", "/review-management.jpg"],
    useCases: [
      "Organize academic conferences with multiple tracks and parallel sessions",
      "Manage paper submissions with automated plagiarism detection",
      "Coordinate peer review process with customizable review forms",
      "Generate digital certificates with QR code verification",
      "Track attendance and engagement metrics",
    ],
    targetAudience:
      "Academic institutions, professional associations, and research organizations hosting conferences, symposiums, or workshops requiring comprehensive submission and review management.",
    requirements: ["Active subscription to any plan", "No additional setup required"],
    faqs: [
      {
        question: "How many conferences can I create?",
        answer:
          "Professional and Enterprise plans support unlimited conferences. Basic plan supports up to 5 active conferences.",
      },
      {
        question: "Is the plagiarism detection accurate?",
        answer:
          "Our plagiarism detection uses advanced algorithms to check submissions against a database of academic papers and web sources, providing detailed similarity reports.",
      },
      {
        question: "Can I customize the submission form?",
        answer:
          "Yes, you can fully customize submission forms with custom fields, file upload requirements, and validation rules.",
      },
    ],
    testimonials: [
      {
        quote:
          "The Conference Management System streamlined our entire conference workflow. We reduced administrative work by 60% and received overwhelmingly positive feedback from authors.",
        author: "Dr. Sarah Johnson",
        role: "Conference Director",
        organization: "IEEE",
      },
      {
        quote:
          "Managing 500+ submissions used to be a nightmare. This system made it effortless with automated workflows and clear dashboards.",
        author: "Prof. Michael Chen",
        role: "Program Chair",
        organization: "ACM",
      },
    ],
    featureCategories: [
      {
        category: "Conference Setup",
        features: [
          {
            name: "Multi-track conferences",
            description: "Organize conferences with multiple tracks and parallel sessions",
          },
          {
            name: "Customizable workflows",
            description: "Define custom submission and review workflows tailored to your needs",
          },
          {
            name: "Branding options",
            description: "Add your logo, colors, and custom domains",
          },
        ],
      },
      {
        category: "Submission Management",
        features: [
          {
            name: "Paper submission portal",
            description: "User-friendly interface for authors to submit papers and supporting materials",
          },
          {
            name: "Plagiarism detection",
            description: "Automated plagiarism checking with detailed similarity reports",
          },
          {
            name: "Version control",
            description: "Track all revisions and resubmissions with complete history",
          },
        ],
      },
      {
        category: "Review Process",
        features: [
          {
            name: "Reviewer assignment",
            description: "Intelligent reviewer matching based on expertise and availability",
          },
          {
            name: "Double-blind review",
            description: "Support for single-blind, double-blind, and open review processes",
          },
          {
            name: "Review forms",
            description: "Customizable review criteria and scoring rubrics",
          },
        ],
      },
    ],
  },
  {
    id: "module-journal",
    name: "Journal Management System",
    slug: "journal-management",
    description: "Scholarly journal publication workflow with article submissions, peer review, and DOI assignment",
    longDescription:
      "Expand beyond conferences with a full-featured journal management system. Manage scholarly publications from submission through peer review, editorial decisions, and final publication with DOI assignment and indexing support.",
    price: 150,
    pricingModel: "ADDON",
    isActive: false,
    status: "COMING_SOON",
    requiredModules: [],
    features: [
      "Article submission portal",
      "Multi-round peer review",
      "Editorial decision workflow",
      "DOI registration integration",
      "Publication scheduling",
      "Issue management",
      "Author communication tools",
      "Reviewer database",
      "Citation tracking",
      "Open access support",
      "Manuscript versioning",
      "Editorial board management",
    ],
    screenshots: [],
    useCases: [
      "Publish academic journals with rigorous peer review processes",
      "Manage editorial workflows with multiple rounds of revisions",
      "Assign DOIs automatically upon acceptance",
      "Track citations and impact metrics",
      "Support both subscription and open access models",
    ],
    targetAudience:
      "Academic publishers, research institutions, and professional societies looking to launch or modernize their journal operations.",
    requirements: ["Professional or Enterprise plan", "Active subscription"],
    faqs: [
      {
        question: "When will this module be available?",
        answer:
          "We expect to launch the Journal Management System in Q2 2025. Sign up for notifications to be notified when it becomes available.",
      },
      {
        question: "Will it support DOI registration?",
        answer: "Yes, we will integrate with Crossref and DataCite for automated DOI assignment.",
      },
      {
        question: "Can I migrate from my current journal system?",
        answer:
          "Yes, we will provide migration tools and support for importing existing articles, reviews, and user data.",
      },
    ],
    testimonials: [],
    roadmap: [
      "Q1 2025: Beta testing with select publishers",
      "Q2 2025: General availability launch",
      "Q3 2025: Advanced indexing integrations (Scopus, Web of Science)",
      "Q4 2025: AI-powered reviewer matching and manuscript screening",
    ],
    featureCategories: [
      {
        category: "Submission Workflow",
        features: [
          {
            name: "Article submission portal",
            description: "Streamlined interface for authors to submit manuscripts and supporting files",
          },
          {
            name: "Manuscript versioning",
            description: "Track all revisions with complete version history and change tracking",
          },
          {
            name: "Author communication",
            description: "Integrated messaging system for editor-author correspondence",
          },
        ],
      },
      {
        category: "Editorial Management",
        features: [
          {
            name: "Editorial board portal",
            description: "Dedicated interface for editors to manage submissions and make decisions",
          },
          {
            name: "Multi-round review",
            description: "Support for multiple revision cycles with tracked decision history",
          },
          {
            name: "Decision workflows",
            description: "Customizable workflows for accept, revise, or reject decisions",
          },
        ],
      },
      {
        category: "Publication",
        features: [
          {
            name: "DOI registration",
            description: "Automated DOI assignment through Crossref integration",
          },
          {
            name: "Issue management",
            description: "Organize articles into volumes and issues with flexible scheduling",
          },
          {
            name: "Open access support",
            description: "Support for hybrid, full open access, and subscription models",
          },
        ],
      },
    ],
  },
  {
    id: "module-campus-partner",
    name: "Campus Partner Program",
    slug: "campus-partner",
    description: "Campus recruitment and partnership management platform (Features pending requirements)",
    longDescription:
      "Connect with universities and manage campus partnerships for student recruitment, campus ambassador programs, and institutional collaborations. This module is currently in planning phase with features being defined based on customer feedback.",
    price: null,
    pricingModel: "COMING_SOON",
    isActive: false,
    status: "PLANNING",
    requiredModules: [],
    features: [],
    screenshots: [],
    useCases: [
      "Recruit campus ambassadors for conference promotion",
      "Manage university partnerships and institutional memberships",
      "Track student engagement and participation rates",
      "Coordinate campus events and workshops",
    ],
    targetAudience:
      "Conference organizers and professional associations looking to build relationships with academic institutions and engage student communities.",
    requirements: ["Professional or Enterprise plan"],
    faqs: [
      {
        question: "What is the expected launch date?",
        answer:
          "This module is in early planning phase. We are currently gathering requirements from potential users. Expected availability is late 2025.",
      },
      {
        question: "Can I influence the features?",
        answer:
          "We encourage you to share your requirements and use cases. Contact us to participate in the planning process.",
      },
    ],
    testimonials: [],
    roadmap: [
      "Q1-Q2 2025: Requirements gathering and feature planning",
      "Q3 2025: Development and beta testing",
      "Q4 2025: Planned general availability",
    ],
  },
]

export const getModuleDetailBySlug = (slug: string) => {
  return MODULE_DETAILS.find((module) => module.slug === slug)
}

export const getModuleDetailById = (id: string) => {
  return MODULE_DETAILS.find((module) => module.id === id)
}

export const getProductionModuleDetails = () => {
  return MODULE_DETAILS.filter((module) => module.status === "PRODUCTION")
}
