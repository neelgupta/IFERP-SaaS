import type {
  CampusPartner,
  Faculty,
  Student,
  Publication,
  BenefitUsage,
  Course,
  Achievement,
  Certification,
} from "@prisma/client"

export type CampusPartnerWithRelations = CampusPartner & {
  faculty: Faculty[]
  students: Student[]
  publications: Publication[]
  benefitUsage: BenefitUsage[]
}

export type FacultyWithRelations = Faculty & {
  campusPartner: CampusPartner
  courses: Course[]
  certifications: Certification[]
}

export type StudentWithRelations = Student & {
  campusPartner: CampusPartner
  achievements: Achievement[]
}
