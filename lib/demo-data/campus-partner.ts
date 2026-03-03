// Demo data for Campus Partner module
export const DEMO_CAMPUS_PARTNER = {
  id: "demo-partner-1",
  organizationId: "default-org-id",
  name: "Demo University",
  email: "partner@university.edu",
  type: "UNIVERSITY",
  status: "ACTIVE",
  contactPerson: "Dr. Michael Anderson",
  phone: "+1-555-0123",
  address: "123 University Avenue",
  city: "Demo City",
  state: "California",
  country: "USA",
  zipCode: "90001",
  website: "https://demouniversity.edu",
  description: "Leading educational institution focused on technology and innovation",
  createdAt: new Date("2024-01-15"),
  updatedAt: new Date("2024-01-15"),
}

export const DEMO_FACULTY_PROFILE = {
  id: "demo-faculty-1",
  userId: "demo-faculty-user-id",
  campusPartnerId: "demo-partner-1",
  name: "Dr. Jane Smith",
  email: "faculty@demo.edu",
  department: "Computer Science",
  designation: "Associate Professor",
  phone: "+1-555-0124",
  officeLocation: "Building A, Room 301",
  bio: "Specializing in algorithms, data structures, and software engineering with 12 years of teaching experience.",
  specialization: ["Algorithms", "Data Structures", "Software Engineering"],
  qualifications: ["Ph.D. in Computer Science", "M.Tech in Software Engineering"],
  experience: "12 years",
  isActive: true,
  createdAt: new Date("2024-02-01"),
  updatedAt: new Date("2024-02-01"),
}

export const DEMO_STUDENT_PROFILE = {
  id: "demo-student-1",
  userId: "demo-student-user-id",
  campusPartnerId: "demo-partner-1",
  name: "John Doe",
  email: "student@demo.edu",
  rollNumber: "CS2024001",
  department: "Computer Science",
  program: "B.Tech",
  semester: "6th Semester",
  phone: "+1-555-0125",
  dateOfBirth: new Date("2002-05-15"),
  address: "456 Student Housing, Demo University",
  city: "Demo City",
  state: "California",
  country: "USA",
  zipCode: "90001",
  enrollmentYear: 2020,
  expectedGraduation: 2024,
  isActive: true,
  createdAt: new Date("2024-02-05"),
  updatedAt: new Date("2024-02-05"),
}

export const DEMO_FACULTY_STUDENTS = [
  {
    id: "demo-student-1",
    name: "John Doe",
    rollNumber: "CS2024001",
    email: "student@demo.edu",
    department: "Computer Science",
    semester: "6th Semester",
    courses: ["Data Structures", "Algorithms"],
  },
  {
    id: "demo-student-2",
    name: "Emily Johnson",
    rollNumber: "CS2024002",
    email: "emily.j@demo.edu",
    department: "Computer Science",
    semester: "6th Semester",
    courses: ["Data Structures", "Software Engineering"],
  },
  {
    id: "demo-student-3",
    name: "Michael Brown",
    rollNumber: "CS2024003",
    email: "michael.b@demo.edu",
    department: "Computer Science",
    semester: "4th Semester",
    courses: ["Algorithms"],
  },
]

export const DEMO_STUDENT_COURSES = [
  {
    id: "course-1",
    name: "Data Structures",
    code: "CS301",
    faculty: "Dr. Jane Smith",
    facultyEmail: "faculty@demo.edu",
    semester: "6th Semester",
    credits: 4,
    attendance: 85,
    grade: "A",
  },
  {
    id: "course-2",
    name: "Algorithms",
    code: "CS302",
    faculty: "Dr. Jane Smith",
    facultyEmail: "faculty@demo.edu",
    semester: "6th Semester",
    credits: 4,
    attendance: 92,
    grade: "A+",
  },
  {
    id: "course-3",
    name: "Database Management",
    code: "CS303",
    faculty: "Dr. Robert Wilson",
    facultyEmail: "robert.w@demo.edu",
    semester: "6th Semester",
    credits: 3,
    attendance: 88,
    grade: "A",
  },
]

export const DEMO_CAMPUS_PARTNER_APPLICATIONS = [
  {
    id: "app-1",
    universityName: "Tech State University",
    contactEmail: "admin@techstate.edu",
    status: "PENDING",
    submittedAt: new Date("2024-03-10"),
  },
  {
    id: "app-2",
    universityName: "Innovation Institute",
    contactEmail: "contact@innovation.edu",
    status: "PENDING",
    submittedAt: new Date("2024-03-12"),
  },
]

// Demo data getters
export function getDemoCampusPartner(email: string) {
  if (email === "partner@university.edu") {
    return DEMO_CAMPUS_PARTNER
  }
  return null
}

export function getDemoFacultyProfile(email: string) {
  if (email === "faculty@demo.edu") {
    return DEMO_FACULTY_PROFILE
  }
  return null
}

export function getDemoStudentProfile(email: string) {
  if (email === "student@demo.edu") {
    return DEMO_STUDENT_PROFILE
  }
  return null
}
