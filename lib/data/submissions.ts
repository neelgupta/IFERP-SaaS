// Shared submission data - single source of truth for both list and detail views

export interface TimelineStep {
  status: string
  date: Date | string | null
  completed: boolean
  current?: boolean
  action?: string
}

export interface Service {
  id: string
  name: string
  status: string
  score?: number
}

export interface CameraReady {
  status: "pending" | "submitted" | "approved" | "rejected"
  version?: number
  submittedAt?: Date
  approvedAt?: Date
  feedback?: string
  reviewedBy?: string
  deadline?: Date
}

export interface Registration {
  isRegistered: boolean
  registrationPassNumber?: string
  registrationDeadline?: string
  registeredAt?: Date
  registrationType?: string
  passId?: string
}

export interface Publication {
  isPublished: boolean
  publishedDate?: Date
  doi?: string
  publicationUrl?: string
  proceedingsName?: string
  publishedAt?: Date
  pages?: string
  volume?: string
}

export interface Author {
  name: string
  email: string
  affiliation: string
  isCorresponding: boolean
}

export interface SubmissionFile {
  name: string
  size: string
  type: string
  uploadedAt: string
}

export interface Review {
  id: string
  reviewer: string
  overallScore: number
  confidence: string
  summary: string
  strengths: string[]
  weaknesses: string[]
  detailedComments: string
  recommendation: string
  submittedAt: string
  revisionRequirements?: string[]
}

export interface AcceptanceDetails {
  presentationType: string
  sessionName: string
  sessionDate?: string
  sessionTime?: string
  sessionRoom?: string
  cameraReadyDeadline: string
  registrationDeadline: string
  decision?: string
  date?: Date
  comments?: string
}

export interface Conference {
  id: string
  name: string
  shortName: string
  fullName?: string
}

export interface Track {
  id: string
  name: string
}

// Phase 1: Editorial Screening
export interface EditorialScreening {
  status: "pending" | "passed" | "rejected" | "revision_required"
  screenedBy?: string
  screenedAt?: Date
  comments?: string
  checklist?: {
    formatCompliant: boolean
    abstractComplete: boolean
    referencesComplete: boolean
    ethicsApproved: boolean
    noConflictOfInterest: boolean
  }
}

// Phase 2: Reviewer Invitation
export type ReviewerInvitationStatus = "pending" | "accepted" | "declined" | "expired"

export interface ReviewerInvitation {
  id: string
  reviewerId: string
  reviewerName: string
  reviewerEmail: string
  status: ReviewerInvitationStatus
  invitedAt: Date
  expiresAt: Date // 24 hours from invitedAt
  acceptedAt?: Date
  declinedAt?: Date
  declineReason?: string
}

// Phase 4: Review Deadline
export interface ReviewDeadline {
  dueDate: Date
  reminderSent: boolean
  overdueNotified: boolean
  extensionRequested?: boolean
  extensionApproved?: boolean
  newDueDate?: Date
}

// Phase 5: Revision Workflow
export interface RevisionRound {
  roundNumber: number
  requestedAt: Date
  comments: string
  attachments?: RevisionAttachment[]
  submittedAt?: Date
  submittedFiles?: SubmissionFile[]
  status: "pending" | "submitted" | "under_review" | "completed"
}

export interface RevisionAttachment {
  id: string
  name: string
  size: string
  type: string
  uploadedAt: Date
  uploadedBy: string
}

// Phase 6: Rejection
export interface RejectionDetails {
  reason: string
  comments: string
  rejectedBy: string
  rejectedAt: Date
  appealable: boolean
  appealDeadline?: Date
}

export interface Submission {
  id: string
  paperId?: string
  title: string
  abstract: string
  status: string
  submissionType: string
  submissionDate?: Date
  lastUpdated?: Date
  createdAt: Date
  updatedAt: Date
  submittedAt?: string | null
  conference: Conference
  track: Track | string
  keywords?: string[]
  _count: { reviews: number; coAuthors: number; revisions?: number }
  services: { serviceType: string; status: string; score?: number }[]
  timeline: TimelineStep[]
  authors?: Author[]
  currentFile?: { name: string; size: number; uploadedAt: Date; url: string }
  reviews?: Review[]
  acceptance?: AcceptanceDetails
  cameraReady?: CameraReady
  registration?: Registration
  publication?: Publication
  editorialScreening?: EditorialScreening
  reviewerInvitations?: ReviewerInvitation[]
  reviewDeadline?: ReviewDeadline
  revisionRounds?: RevisionRound[]
  rejection?: RejectionDetails
  certificate?: {
    available: boolean
    type: string
    generatedAt: Date
    url: string
  }
  stage?: "registered" | "participated"
}

// Shared submissions data
export const submissions: Record<string, Submission> = {
  "sub-1": {
    id: "sub-1",
    paperId: "2024-01-15-000001",
    title: "Machine Learning Approaches for Natural Language Processing in Low-Resource Languages",
    abstract:
      "This paper explores novel machine learning techniques for improving NLP capabilities in languages with limited training data. We propose a transfer learning approach that leverages multilingual models to achieve state-of-the-art results on several benchmark datasets. Our method demonstrates significant improvements over existing approaches, particularly for morphologically rich languages.",
    status: "UNDER_REVIEW",
    submissionType: "FULL_PAPER",
    createdAt: new Date("2024-01-15"),
    updatedAt: new Date("2024-01-20"),
    submittedAt: "2024-01-15T10:30:00Z",
    conference: { id: "conf-1", name: "International Conference on AI 2024", shortName: "ICAI 2024" },
    track: { id: "track-1", name: "Machine Learning" },
    keywords: ["NLP", "Machine Learning", "Transfer Learning", "Low-Resource Languages"],
    _count: { reviews: 2, coAuthors: 3 },
    services: [
      { serviceType: "manuscript-editing", status: "completed" },
      { serviceType: "plagiarism", status: "completed", score: 8 },
      { serviceType: "journal-scope", status: "completed" },
      { serviceType: "proofreading", status: "completed" },
      { serviceType: "peer-review", status: "completed" },
      { serviceType: "submission-assistance", status: "in-progress" },
      { serviceType: "publication-pathway", status: "pending" },
    ],
    timeline: [
      { status: "DRAFT", date: new Date("2024-01-10"), completed: true },
      { status: "SUBMITTED", date: new Date("2024-01-15"), completed: true },
      { status: "UNDER_REVIEW", date: new Date("2024-01-18"), completed: true, current: true },
      { status: "DECISION", date: null, completed: false },
    ],
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@stanford.edu",
        affiliation: "Stanford University",
        isCorresponding: true,
      },
      { name: "Jane Smith", email: "jane@example.com", affiliation: "MIT", isCorresponding: false },
      { name: "Bob Wilson", email: "bob@example.com", affiliation: "Stanford University", isCorresponding: false },
    ],
    currentFile: {
      name: "manuscript.pdf",
      size: 2400000,
      uploadedAt: new Date("2024-01-15"),
      url: "/files/manuscript.pdf",
    },
    reviews: [],
    acceptance: null,
    cameraReady: null,
    registration: null,
    publication: null,
  },
  "sub-2": {
    id: "sub-2",
    paperId: "2024-01-10-000001",
    title: "Blockchain-Based Secure Voting System for Democratic Elections",
    abstract:
      "This research investigates the application of blockchain technology in modern supply chain management systems. We present a comprehensive framework for implementing distributed ledger solutions that enhance transparency, traceability, and efficiency across global supply networks.",
    status: "ACCEPTED",
    submissionType: "FULL_PAPER",
    createdAt: new Date("2024-01-10"),
    updatedAt: new Date("2024-01-25"),
    submittedAt: "2023-12-01T09:00:00Z",
    conference: { id: "conf-2", name: "Tech Innovation Summit 2024", shortName: "TIS 2024" },
    track: { id: "track-2", name: "Blockchain" },
    keywords: ["Blockchain", "Supply Chain", "Distributed Ledger", "Transparency"],
    _count: { reviews: 3, coAuthors: 2 },
    services: [{ serviceType: "plagiarism", status: "completed", score: 5 }],
    timeline: [
      { status: "DRAFT", date: new Date("2024-01-05"), completed: true },
      { status: "SUBMITTED", date: new Date("2024-01-10"), completed: true },
      { status: "UNDER_REVIEW", date: new Date("2024-01-12"), completed: true },
      { status: "ACCEPTED", date: new Date("2024-01-25"), completed: true, current: true },
      { status: "CAMERA_READY", date: null, completed: false, action: "Upload camera-ready" },
      { status: "PUBLISHED", date: null, completed: false },
    ],
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@stanford.edu",
        affiliation: "Stanford University",
        isCorresponding: true,
      },
      {
        name: "Carol Brown",
        email: "carol@example.com",
        affiliation: "Harvard Business School",
        isCorresponding: false,
      },
    ],
    currentFile: {
      name: "blockchain_paper.pdf",
      size: 1800000,
      uploadedAt: new Date("2023-12-01"),
      url: "/files/blockchain_paper.pdf",
    },
    reviews: [
      {
        id: "rev-1",
        reviewer: "Reviewer 1",
        overallScore: 8,
        confidence: "High",
        summary: "Well-written paper with solid contributions to the field of blockchain in supply chain management.",
        strengths: ["Novel framework", "Comprehensive evaluation", "Clear presentation"],
        weaknesses: ["Limited real-world validation", "Could expand on scalability concerns"],
        detailedComments: "The authors present a compelling case for blockchain adoption in supply chains.",
        recommendation: "Accept",
        submittedAt: "2024-01-10",
      },
      {
        id: "rev-2",
        reviewer: "Reviewer 2",
        overallScore: 7,
        confidence: "Medium",
        summary: "Good contribution with practical implications for industry adoption of blockchain technology.",
        strengths: ["Practical approach", "Good literature review", "Industry relevance"],
        weaknesses: ["Missing comparison with existing solutions", "Security analysis could be deeper"],
        detailedComments: "This paper addresses an important topic and provides valuable insights for practitioners.",
        recommendation: "Accept with minor revisions",
        submittedAt: "2024-01-12",
      },
    ],
    acceptance: {
      presentationType: "Oral Presentation",
      sessionName: "Session 3A: Blockchain Applications",
      cameraReadyDeadline: "February 15, 2024",
      registrationDeadline: "February 10, 2024",
    },
    cameraReady: null,
    registration: {
      isRegistered: true,
      registrationPassNumber: "TIS-2024-REG-005678",
      registrationDeadline: "2024-02-10",
    },
    publication: null,
    stage: "registered",
  },
  "sub-3": {
    id: "sub-3",
    paperId: "2024-01-05-000001",
    title: "Quantum Computing Applications in Cryptography",
    abstract:
      "Smart cities rely heavily on IoT infrastructure, making security a critical concern. This paper provides an in-depth analysis of security vulnerabilities in smart city IoT deployments and proposes a multi-layered security framework.",
    status: "REVISION_REQUESTED",
    submissionType: "ABSTRACT",
    createdAt: new Date("2024-01-05"),
    updatedAt: new Date("2024-01-18"),
    submittedAt: "2024-01-05T14:20:00Z",
    conference: { id: "conf-1", name: "International Conference on AI 2024", shortName: "ICAI 2024" },
    track: { id: "track-3", name: "Security" },
    keywords: ["IoT", "Security", "Smart Cities", "Cybersecurity"],
    _count: { reviews: 2, coAuthors: 1 },
    services: [{ serviceType: "proofreading", status: "in-progress" }],
    timeline: [
      { status: "DRAFT", date: new Date("2024-01-01"), completed: true },
      { status: "SUBMITTED", date: new Date("2024-01-05"), completed: true },
      { status: "UNDER_REVIEW", date: new Date("2024-01-08"), completed: true },
      {
        status: "REVISION_REQUESTED",
        date: new Date("2024-01-18"),
        completed: true,
        current: true,
        action: "Submit revision",
      },
      { status: "RE_REVIEW", date: null, completed: false },
      { status: "DECISION", date: null, completed: false },
    ],
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@stanford.edu",
        affiliation: "Stanford University",
        isCorresponding: true,
      },
      {
        name: "Michael Rodriguez",
        email: "m.rodriguez@berkeley.edu",
        affiliation: "UC Berkeley",
        isCorresponding: false,
      },
    ],
    currentFile: {
      name: "iot_security.pdf",
      size: 3100000,
      uploadedAt: new Date("2024-01-05"),
      url: "/files/iot_security.pdf",
    },
    reviews: [
      {
        id: "rev-3",
        reviewer: "Reviewer 1",
        overallScore: 5,
        confidence: "High",
        summary: "Interesting topic but needs significant improvements in methodology and evaluation.",
        strengths: ["Important topic", "Good problem statement"],
        weaknesses: ["Weak evaluation", "Missing related work", "Unclear threat model"],
        detailedComments: "The paper addresses an important problem but the current evaluation is insufficient.",
        recommendation: "Major revision required",
        submittedAt: "2024-01-20",
        revisionRequirements: [
          "Add comprehensive comparison with existing security frameworks",
          "Include real-world case studies or simulations",
          "Clarify the threat model and attack scenarios",
          "Expand the related work section",
        ],
      },
    ],
    acceptance: null,
    cameraReady: null,
    registration: null,
    publication: null,
    revisionRounds: [
      {
        roundNumber: 1,
        requestedAt: new Date("2024-01-20"),
        comments:
          "Please address the reviewers' concerns about methodology and expand the evaluation section. We also require a more detailed threat model.",
        attachments: [
          {
            id: "att-1",
            name: "revision-guidelines.pdf",
            size: "245 KB",
            type: "application/pdf",
            uploadedAt: new Date("2024-01-20"),
            uploadedBy: "Editorial Office",
          },
          {
            id: "att-2",
            name: "formatting-template.docx",
            size: "128 KB",
            type: "application/docx",
            uploadedAt: new Date("2024-01-20"),
            uploadedBy: "Editorial Office",
          },
        ],
        status: "pending" as const,
      },
    ],
  },
  "sub-4": {
    id: "sub-4",
    paperId: "2024-01-20-000001",
    title: "Deep Learning for Medical Image Analysis",
    abstract:
      "This paper presents a novel deep learning architecture for medical image analysis, focusing on early disease detection in radiology images. Our approach combines convolutional neural networks with attention mechanisms.",
    status: "DRAFT",
    submissionType: "FULL_PAPER",
    createdAt: new Date("2024-01-20"),
    updatedAt: new Date("2024-01-20"),
    submittedAt: null,
    conference: { id: "conf-2", name: "Tech Innovation Summit 2024", shortName: "TIS 2024" },
    track: { id: "track-1", name: "Machine Learning" },
    keywords: ["Deep Learning", "Medical Imaging", "CNN", "Healthcare"],
    _count: { coAuthors: 4 },
    services: [],
    timeline: [
      { status: "DRAFT", date: new Date("2024-01-20"), completed: true, current: true, action: "Complete & Submit" },
      { status: "SUBMITTED", date: null, completed: false },
      { status: "UNDER_REVIEW", date: null, completed: false },
      { status: "DECISION", date: null, completed: false },
    ],
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@university.edu",
        affiliation: "University of Technology",
        isCorresponding: true,
      },
      {
        name: "Emily Zhang",
        email: "e.zhang@cmu.edu",
        affiliation: "Carnegie Mellon University",
        isCorresponding: false,
      },
      { name: "David Park", email: "d.park@gatech.edu", affiliation: "Georgia Tech", isCorresponding: false },
      { name: "Lisa Wang", email: "l.wang@cornell.edu", affiliation: "Cornell University", isCorresponding: false },
    ],
    currentFile: null,
    reviews: [],
    acceptance: null,
    cameraReady: null,
    registration: null,
    publication: null,
  },
  "sub-6": {
    id: "sub-6",
    paperId: "2023-12-01-000001",
    title: "Advanced Neural Architecture Search for Edge Devices",
    abstract:
      "This paper examines the role of edge computing in Industrial IoT environments, proposing an architecture that optimizes latency and bandwidth while maintaining security.",
    status: "REJECTED",
    submissionType: "ABSTRACT",
    createdAt: new Date("2023-12-01"),
    updatedAt: new Date("2024-01-10"),
    submittedAt: "2023-11-15T10:00:00Z",
    conference: { id: "conf-2", name: "Tech Innovation Summit 2024", shortName: "TIS 2024" },
    track: { id: "track-2", name: "Blockchain" },
    keywords: ["Edge Computing", "Industrial IoT", "Latency", "Architecture"],
    _count: { reviews: 3, coAuthors: 3 },
    services: [],
    timeline: [
      { status: "DRAFT", date: new Date("2023-11-25"), completed: true },
      { status: "SUBMITTED", date: new Date("2023-12-01"), completed: true },
      { status: "UNDER_REVIEW", date: new Date("2023-12-05"), completed: true },
      { status: "REJECTED", date: new Date("2024-01-10"), completed: true, current: true, action: "View feedback" },
    ],
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@stanford.edu",
        affiliation: "Stanford University",
        isCorresponding: true,
      },
      { name: "Priya Sharma", email: "p.sharma@iitd.ac.in", affiliation: "IIT Delhi", isCorresponding: false },
      { name: "Robert Kim", email: "r.kim@kaist.ac.kr", affiliation: "KAIST", isCorresponding: false },
    ],
    currentFile: {
      name: "edge_computing.pdf",
      size: 2000000,
      uploadedAt: new Date("2023-11-15"),
      url: "/files/edge_computing.pdf",
    },
    reviews: [
      {
        id: "rev-4",
        reviewer: "Reviewer 1",
        overallScore: 4,
        confidence: "High",
        summary: "The paper lacks novelty and the evaluation is insufficient.",
        strengths: ["Clear writing"],
        weaknesses: ["Limited novelty", "Insufficient evaluation", "Missing comparison with state-of-the-art"],
        detailedComments: "While the paper is well-written, it does not provide sufficient novelty.",
        recommendation: "Reject",
        submittedAt: "2024-01-05",
      },
    ],
    acceptance: null,
    cameraReady: null,
    registration: {
      isRegistered: true,
      registrationPassNumber: "TIS-2024-REG-005678",
      registrationDeadline: "2024-02-10",
    },
    publication: null,
    rejection: {
      category: "novelty",
      reason: "Lack of Novelty",
      detailedComments:
        "After careful consideration by the program committee, we regret to inform you that your submission has been rejected.\n\nThe main concerns raised by the reviewers are:\n\n1. The contribution is incremental and does not provide sufficient novelty over existing edge computing solutions.\n\n2. The evaluation lacks comparison with state-of-the-art approaches in the field.\n\n3. The proposed architecture does not address key challenges such as heterogeneity and fault tolerance.\n\nWe encourage you to address these concerns and consider submitting an improved version to future conferences.",
      rejectedBy: "Program Committee Chair",
      rejectedAt: new Date("2024-01-10"),
      allowResubmission: true,
    },
  },
  "sub-7": {
    id: "sub-7",
    paperId: "2024-01-05-000002",
    title: "Sustainable Energy Management in Smart Cities",
    abstract:
      "This paper explores sustainable computing practices and energy-efficient algorithms for reducing the carbon footprint of modern data centers while maintaining performance standards.",
    status: "WITHDRAWN",
    submissionType: "FULL_PAPER",
    createdAt: new Date("2024-01-05"),
    updatedAt: new Date("2024-01-20"),
    submittedAt: "2024-01-08T14:30:00Z",
    conference: { id: "conf-1", name: "International Conference on AI 2024", shortName: "ICAI 2024" },
    track: { id: "track-1", name: "Machine Learning" },
    keywords: ["Green Computing", "Data Centers", "Sustainability", "Energy Efficiency"],
    _count: { reviews: 0, coAuthors: 2 },
    services: [{ serviceType: "plagiarism", status: "completed", score: 12 }],
    timeline: [
      { status: "DRAFT", date: new Date("2024-01-05"), completed: true },
      { status: "UNDER_REVIEW", date: new Date("2024-01-08"), completed: true },
      { status: "WITHDRAWN", date: new Date("2024-01-20"), completed: true, current: true },
    ],
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@stanford.edu",
        affiliation: "Stanford University",
        isCorresponding: true,
      },
      { name: "Emily Watson", email: "e.watson@mit.edu", affiliation: "MIT", isCorresponding: false },
      { name: "David Park", email: "d.park@berkeley.edu", affiliation: "UC Berkeley", isCorresponding: false },
    ],
    currentFile: {
      name: "sustainable_computing.pdf",
      size: 1800000,
      uploadedAt: new Date("2024-01-08"),
      url: "/files/sustainable_computing.pdf",
    },
    reviews: [],
    acceptance: null,
    cameraReady: null,
    registration: null,
    publication: null,
  },
  "sub-8": {
    id: "sub-8",
    paperId: "2024-01-08-000001",
    title: "Autonomous Vehicle Navigation Using Deep Reinforcement Learning",
    abstract:
      "Smart cities rely heavily on IoT infrastructure, making security a critical concern. This paper provides an in-depth analysis of security vulnerabilities in smart city IoT deployments and proposes a multi-layered security framework.",
    status: "ACCEPTED",
    submissionType: "FULL_PAPER",
    createdAt: new Date("2024-01-08"),
    updatedAt: new Date("2024-02-01"),
    submittedAt: "2024-01-08T10:00:00Z",
    conference: { id: "conf-2", name: "Tech Innovation Summit 2024", shortName: "TIS 2024" },
    track: { id: "track-1", name: "Machine Learning" },
    keywords: ["Neural Networks", "Real-Time Systems", "Optimization", "Embedded Systems"],
    _count: { reviews: 3, coAuthors: 2 },
    services: [{ serviceType: "plagiarism", status: "completed", score: 4 }],
    timeline: [
      { status: "DRAFT", date: new Date("2024-01-05"), completed: true },
      { status: "SUBMITTED", date: new Date("2024-01-08"), completed: true },
      { status: "UNDER_REVIEW", date: new Date("2024-01-10"), completed: true },
      { status: "ACCEPTED", date: new Date("2024-01-20"), completed: true },
      {
        status: "CAMERA_READY",
        date: new Date("2024-01-28"),
        completed: false,
        current: true,
        action: "Re-upload camera-ready",
      },
      { status: "PUBLISHED", date: null, completed: false },
    ],
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@stanford.edu",
        affiliation: "Stanford University",
        isCorresponding: true,
      },
      {
        name: "Anna Mueller",
        email: "a.mueller@tum.de",
        affiliation: "Technical University of Munich",
        isCorresponding: false,
      },
    ],
    currentFile: {
      name: "neural_network_optimization.pdf",
      size: 2200000,
      uploadedAt: new Date("2024-01-08"),
      url: "/files/neural_network_optimization.pdf",
    },
    reviews: [
      {
        id: "rev-5",
        reviewer: "Reviewer 1",
        overallScore: 8,
        confidence: "High",
        summary: "Excellent work on neural network optimization for real-time systems.",
        strengths: ["Novel optimization techniques", "Comprehensive benchmarks", "Practical applications"],
        weaknesses: ["Limited to specific hardware platforms"],
        detailedComments:
          "The paper makes significant contributions to the field of real-time neural network deployment.",
        recommendation: "Accept",
        submittedAt: "2024-01-18",
      },
    ],
    acceptance: {
      presentationType: "Oral Presentation",
      sessionName: "Session 4B: Machine Learning Systems",
      cameraReadyDeadline: "2024-02-15",
      registrationDeadline: "2024-02-10",
    },
    cameraReady: {
      status: "rejected",
      version: 1,
      submittedAt: new Date("2024-01-28"),
      feedback:
        "Please fix formatting on page 3 and update references to follow IEEE style. Figure 2 resolution is too low for print.",
      reviewedBy: "Technical Committee",
      deadline: new Date("2024-02-15"),
    },
    registration: {
      isRegistered: true,
      registrationPassNumber: "TIS-2024-REG-005678",
      registrationDeadline: "2024-02-10",
    },
    publication: null,
    stage: "participated",
  },
  "sub-13": {
    id: "sub-13",
    paperId: "2024-01-18-000001",
    title: "Edge Computing Optimization for Real-Time IoT Applications",
    abstract:
      "This paper presents a novel framework for optimizing edge computing resources in real-time IoT environments. Our approach introduces adaptive load balancing algorithms that dynamically distribute processing tasks across edge nodes, achieving significant latency reductions while maintaining energy efficiency. Experimental results demonstrate a 45% improvement in response time compared to traditional cloud-based architectures.",
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@university.edu",
        affiliation: "University of Technology",
        isCorresponding: true,
      },
      {
        name: "Robert Kim",
        email: "r.kim@techlab.org",
        affiliation: "Tech Research Lab",
        isCorresponding: false,
      },
    ],
    status: "ACCEPTED",
    submissionType: "FULL_PAPER",
    conference: {
      id: "icai-2024",
      name: "International Conference on Artificial Intelligence 2024",
      shortName: "ICAI 2024",
      fullName: "International Conference on Artificial Intelligence 2024",
    },
    track: "IoT & Edge Computing",
    submissionDate: new Date("2024-01-18"),
    lastUpdated: new Date("2024-02-05"),
    _count: {
      coAuthors: 1,
      revisions: 2,
    },
    currentFile: {
      name: "edge_computing_iot_final.pdf",
      size: 1850000,
      uploadedAt: new Date("2024-02-01"),
      url: "/files/edge_computing_iot_final.pdf",
    },
    services: [
      {
        serviceType: "plagiarism",
        status: "completed",
        score: 5,
      },
      {
        serviceType: "proofreading",
        status: "completed",
      },
    ],
    acceptance: {
      acceptedAt: new Date("2024-01-30"),
      presentationType: "Oral Presentation",
      sessionName: "Session 2A: Edge Computing & IoT",
      cameraReadyDeadline: "2024-02-20",
      registrationDeadline: "2024-02-15",
    },
    cameraReady: {
      status: "approved",
      version: 2,
      submittedAt: new Date("2024-02-03"),
      feedback: "Camera-ready version approved. Ready for publication.",
      reviewedBy: "Technical Committee",
      deadline: new Date("2024-02-20"),
    },
    registration: {
      isRegistered: false,
      registrationPassNumber: null,
      registrationDeadline: "2024-02-15",
    },
    publication: null,
    stage: "registered",
  },
  "sub-14": {
    id: "sub-14",
    paperId: "2024-01-12-000001",
    title: "Federated Learning for Privacy-Preserving Healthcare Analytics",
    abstract:
      "This paper presents a novel federated learning framework designed for healthcare applications, enabling collaborative model training across multiple hospitals while preserving patient privacy through differential privacy mechanisms.",
    status: "ACCEPTED",
    submissionType: "FULL_PAPER",
    createdAt: new Date("2024-01-12"),
    updatedAt: new Date("2024-02-05"),
    submittedAt: "2024-01-12T14:30:00Z",
    conference: { id: "conf-1", name: "International Conference on AI 2024", shortName: "ICAI 2024" },
    track: { id: "track-1", name: "Machine Learning" },
    keywords: ["Federated Learning", "Healthcare", "Privacy", "Differential Privacy"],
    _count: { reviews: 3, coAuthors: 3 },
    services: [{ serviceType: "plagiarism", status: "completed", score: 2 }],
    timeline: [
      { status: "DRAFT", date: new Date("2024-01-10"), completed: true },
      { status: "SUBMITTED", date: new Date("2024-01-12"), completed: true },
      { status: "UNDER_REVIEW", date: new Date("2024-01-14"), completed: true },
      { status: "ACCEPTED", date: new Date("2024-01-28"), completed: true },
      {
        status: "CAMERA_READY",
        date: new Date("2024-02-05"),
        completed: false,
        current: true,
        action: "Awaiting review",
      },
      { status: "PUBLISHED", date: null, completed: false },
    ],
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@stanford.edu",
        affiliation: "Stanford University",
        isCorresponding: true,
      },
      {
        name: "Dr. Michael Roberts",
        email: "m.roberts@mit.edu",
        affiliation: "MIT",
        isCorresponding: false,
      },
      {
        name: "Dr. Lisa Wang",
        email: "lisa.wang@berkeley.edu",
        affiliation: "UC Berkeley",
        isCorresponding: false,
      },
    ],
    currentFile: {
      name: "federated_learning_healthcare.pdf",
      size: 2800000,
      uploadedAt: new Date("2024-02-05"),
      url: "/files/federated_learning_healthcare.pdf",
    },
    reviews: [
      {
        id: "rev-10",
        reviewer: "Reviewer 1",
        overallScore: 9,
        confidence: "High",
        summary: "Outstanding contribution to privacy-preserving healthcare analytics.",
        strengths: ["Novel privacy mechanisms", "Strong theoretical foundation", "Practical healthcare applications"],
        weaknesses: ["Could benefit from larger scale experiments"],
        detailedComments: "The paper presents a significant advancement in federated learning for healthcare.",
        recommendation: "Accept",
        submittedAt: "2024-01-26",
      },
    ],
    acceptance: {
      presentationType: "Oral Presentation",
      sessionName: "Session 2A: Privacy & Security in AI",
      cameraReadyDeadline: "2024-02-20",
      registrationDeadline: "2024-02-15",
    },
    cameraReady: {
      status: "pending",
      version: 1,
      submittedAt: new Date("2024-02-05"),
      feedback: null,
      reviewedBy: null,
      deadline: new Date("2024-02-20"),
    },
    registration: null,
    publication: null,
    stage: "registered",
  },
  "sub-15": {
    id: "sub-15",
    paperId: "2024-01-18-000002",
    title: "Blockchain-Based Secure Data Sharing in Distributed IoT Networks",
    abstract:
      "This research proposes a blockchain-based framework for secure and efficient data sharing across distributed IoT networks. Our approach leverages smart contracts to automate access control and ensure data integrity, while implementing a novel consensus mechanism optimized for resource-constrained IoT devices.",
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@university.edu",
        affiliation: "University of Technology",
        isCorresponding: true,
      },
      {
        name: "Alex Thompson",
        email: "a.thompson@blockchain.io",
        affiliation: "Blockchain Research Institute",
        isCorresponding: false,
      },
      {
        name: "Dr. Lisa Wang",
        email: "l.wang@iotlab.edu",
        affiliation: "IoT Research Laboratory",
        isCorresponding: false,
      },
    ],
    status: "ACCEPTED",
    submissionType: "FULL_PAPER",
    conference: {
      id: "icai-2024",
      name: "International Conference on Artificial Intelligence 2024",
      shortName: "ICAI 2024",
      fullName: "International Conference on Artificial Intelligence 2024",
    },
    track: "Blockchain & Security",
    submissionDate: new Date("2024-01-18"),
    createdAt: new Date("2024-01-18"),
    lastUpdated: new Date("2024-02-10"),
    _count: {
      coAuthors: 2,
      revisions: 2,
    },
    currentFile: {
      name: "blockchain_iot_security_final.pdf",
      size: 2100000,
      uploadedAt: new Date("2024-02-08"),
      url: "/files/blockchain_iot_security_final.pdf",
    },
    services: [
      {
        serviceType: "plagiarism",
        status: "completed",
        score: 3,
      },
      {
        serviceType: "proofreading",
        status: "completed",
      },
    ],
    acceptance: {
      acceptedAt: new Date("2024-01-28"),
      presentationType: "Oral Presentation",
      sessionName: "Session 3B: Security & Blockchain",
      cameraReadyDeadline: "2024-02-20",
      registrationDeadline: "2024-02-15",
    },
    cameraReady: {
      status: "approved",
      version: 1,
      submittedAt: new Date("2024-02-05"),
      feedback: "Camera-ready version approved. Excellent formatting.",
      reviewedBy: "Technical Committee",
      deadline: new Date("2024-02-20"),
    },
    registration: {
      isRegistered: true,
      registrationPassNumber: "ICAI-2024-REG-001567",
      registrationDeadline: "2024-02-15",
    },
    publication: null,
    stage: "registered",
  },
  "sub-16": {
    id: "sub-16",
    paperId: "2024-01-19-000003",
    title: "Deep Reinforcement Learning for Autonomous Vehicle Navigation in Complex Urban Environments",
    abstract:
      "This paper presents a novel deep reinforcement learning framework for autonomous vehicle navigation in complex urban scenarios. Our approach combines hierarchical policy learning with attention-based perception modules to achieve state-of-the-art performance in challenging traffic conditions, including pedestrian interactions and multi-agent coordination.",
    authors: [
      {
        name: "Dr. Sarah Chen",
        email: "sarah.chen@university.edu",
        affiliation: "University of Technology",
        isCorresponding: true,
      },
      {
        name: "Michael Rodriguez",
        email: "m.rodriguez@autotech.com",
        affiliation: "AutoTech Research Labs",
        isCorresponding: false,
      },
    ],
    status: "ACCEPTED",
    submissionType: "FULL_PAPER",
    conference: {
      id: "icai-2024",
      name: "International Conference on Artificial Intelligence 2024",
      shortName: "ICAI 2024",
      fullName: "International Conference on Artificial Intelligence 2024",
    },
    track: "Machine Learning",
    submissionDate: new Date("2024-01-19"),
    createdAt: new Date("2024-01-19"),
    lastUpdated: new Date("2024-02-12"),
    _count: {
      coAuthors: 1,
      revisions: 3,
    },
    currentFile: {
      name: "autonomous_navigation_final.pdf",
      size: 2450000,
      uploadedAt: new Date("2024-02-10"),
      url: "/files/autonomous_navigation_final.pdf",
    },
    services: [
      {
        serviceType: "plagiarism",
        status: "completed",
        score: 2,
      },
      {
        serviceType: "proofreading",
        status: "completed",
      },
      {
        serviceType: "formatting",
        status: "completed",
      },
    ],
    reviews: [
      {
        reviewerId: "rev-001",
        reviewerName: "Reviewer A",
        overallScore: 9,
        confidenceScore: 5,
        strengths: [
          "Novel approach to hierarchical policy learning",
          "Comprehensive experiments with real-world data",
          "Clear presentation of methodology",
        ],
        weaknesses: ["Could expand discussion on computational requirements"],
        detailedComments:
          "Excellent work demonstrating practical applicability of deep RL in autonomous driving scenarios.",
        recommendation: "Accept",
        submittedAt: "2024-01-28",
      },
      {
        reviewerId: "rev-002",
        reviewerName: "Reviewer B",
        overallScore: 8,
        confidenceScore: 4,
        strengths: ["Strong theoretical foundation", "Innovative attention mechanism"],
        weaknesses: ["Limited comparison with traditional planning methods"],
        detailedComments: "The paper makes significant contributions to the field of autonomous navigation.",
        recommendation: "Accept",
        submittedAt: "2024-01-29",
      },
    ],
    acceptance: {
      acceptedAt: new Date("2024-02-01"),
      presentationType: "Oral Presentation",
      sessionName: "Session 1A: Autonomous Systems & Robotics",
      cameraReadyDeadline: "2024-02-20",
      registrationDeadline: "2024-02-15",
    },
    cameraReady: {
      status: "approved",
      version: 2,
      submittedAt: new Date("2024-02-10"),
      feedback: "Camera-ready version approved. Paper meets all formatting requirements.",
      reviewedBy: "Technical Committee",
      deadline: new Date("2024-02-20"),
    },
    registration: {
      isRegistered: true,
      registrationPassNumber: "ICAI-2024-REG-001892",
      registrationDeadline: "2024-02-15",
    },
    publication: {
      doi: "10.1234/icai2024.0003",
      publishedAt: new Date("2024-02-12"),
    },
    // Certificate available for download
    certificate: {
      available: true,
      type: "participation",
      generatedAt: new Date("2024-02-12"),
      url: "/certificates/participation-2024-01-19-000003.pdf",
    },
    stage: "participated",
  },
}

// Helper function to get submission by ID
export function getSubmission(id: string): Submission | undefined {
  return submissions[id]
}

// Helper function to get submission by paperId
export function getSubmissionByPaperId(paperId: string): Submission | undefined {
  return Object.values(submissions).find((sub) => sub.paperId === paperId)
}

// Helper function to get all submissions as array
export function getAllSubmissions(): Submission[] {
  // Last updated: 2024-01-15 - paperId format YYYY-MM-DD-NNNNNN
  return Object.values(submissions)
}

// Helper function to get track name (handles both string and object format)
export function getTrackName(track: Track | string): string {
  return typeof track === "string" ? track : track.name
}
