import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  ArrowLeft,
  Mail,
  Phone,
  Building,
  GraduationCap,
  Calendar,
  FileText,
  Award,
  BookOpen,
  Users,
  Globe,
  CheckCircle,
  Clock,
} from "lucide-react"

// Mock faculty data - in real app, fetch by ID
const facultyData: Record<
  string,
  {
    id: string
    name: string
    email: string
    phone: string
    institution: string
    department: string
    designation: string
    isActivated: boolean
    isPrimeMember: boolean
    joinedDate: string
    avatar?: string
    researchAreas: string[]
    publications: Array<{
      id: string
      title: string
      journal: string
      year: string
      citations: number
      type: string
    }>
    conferences: Array<{
      id: string
      name: string
      date: string
      role: string
      location: string
    }>
    sdgContributions: Array<{
      sdg: number
      title: string
      count: number
    }>
    stats: {
      publications: number
      conferences: number
      workshops: number
      citations: number
    }
  }
> = {
  "1": {
    id: "1",
    name: "Dr. Sarah Johnson",
    email: "sarah.johnson@university.edu",
    phone: "+1 (555) 123-4567",
    institution: "Tech University",
    department: "Computer Science",
    designation: "Associate Professor",
    isActivated: true,
    isPrimeMember: true,
    joinedDate: "2024-06-15",
    researchAreas: ["Artificial Intelligence", "Machine Learning", "Data Science", "Neural Networks"],
    publications: [
      {
        id: "p1",
        title: "Deep Learning Approaches for Natural Language Processing",
        journal: "IEEE Transactions on AI",
        year: "2024",
        citations: 45,
        type: "Journal",
      },
      {
        id: "p2",
        title: "Efficient Neural Network Architectures for Edge Computing",
        journal: "ACM Computing Surveys",
        year: "2024",
        citations: 32,
        type: "Journal",
      },
      {
        id: "p3",
        title: "A Survey on Transfer Learning in NLP",
        journal: "IFERP Conference Proceedings",
        year: "2023",
        citations: 28,
        type: "Conference",
      },
      {
        id: "p4",
        title: "Optimizing Transformer Models for Resource-Constrained Devices",
        journal: "Nature Machine Intelligence",
        year: "2023",
        citations: 56,
        type: "Journal",
      },
      {
        id: "p5",
        title: "Federated Learning for Privacy-Preserving AI",
        journal: "International AI Conference",
        year: "2023",
        citations: 19,
        type: "Conference",
      },
    ],
    conferences: [
      {
        id: "c1",
        name: "International AI Conference 2024",
        date: "2024-11-15",
        role: "Keynote Speaker",
        location: "Singapore",
      },
      { id: "c2", name: "IFERP Research Summit", date: "2024-09-20", role: "Paper Presenter", location: "Dubai" },
      {
        id: "c3",
        name: "IEEE Machine Learning Symposium",
        date: "2024-06-10",
        role: "Panel Member",
        location: "Tokyo",
      },
    ],
    sdgContributions: [
      { sdg: 4, title: "Quality Education", count: 8 },
      { sdg: 9, title: "Industry, Innovation & Infrastructure", count: 5 },
      { sdg: 17, title: "Partnerships for the Goals", count: 3 },
    ],
    stats: {
      publications: 15,
      conferences: 8,
      workshops: 5,
      citations: 180,
    },
  },
  "2": {
    id: "2",
    name: "Dr. Michael Chen",
    email: "m.chen@institute.edu",
    phone: "+1 (555) 234-5678",
    institution: "Research Institute",
    department: "Engineering",
    designation: "Professor",
    isActivated: true,
    isPrimeMember: true,
    joinedDate: "2024-05-10",
    researchAreas: ["Robotics", "Control Systems", "Mechatronics", "Automation"],
    publications: [
      {
        id: "p1",
        title: "Advanced Control Systems for Autonomous Robots",
        journal: "Robotics and Automation Letters",
        year: "2024",
        citations: 38,
        type: "Journal",
      },
      {
        id: "p2",
        title: "Human-Robot Collaboration in Manufacturing",
        journal: "IEEE Robotics",
        year: "2024",
        citations: 52,
        type: "Journal",
      },
      {
        id: "p3",
        title: "Sensor Fusion Techniques for Mobile Robots",
        journal: "IFERP Engineering Conference",
        year: "2023",
        citations: 24,
        type: "Conference",
      },
    ],
    conferences: [
      {
        id: "c1",
        name: "International Robotics Conference 2024",
        date: "2024-10-20",
        role: "Paper Presenter",
        location: "Berlin",
      },
      {
        id: "c2",
        name: "IFERP Engineering Summit",
        date: "2024-08-15",
        role: "Workshop Conductor",
        location: "London",
      },
    ],
    sdgContributions: [
      { sdg: 9, title: "Industry, Innovation & Infrastructure", count: 12 },
      { sdg: 8, title: "Decent Work and Economic Growth", count: 6 },
      { sdg: 12, title: "Responsible Consumption", count: 4 },
    ],
    stats: {
      publications: 22,
      conferences: 12,
      workshops: 8,
      citations: 245,
    },
  },
  "3": {
    id: "3",
    name: "Prof. Emily Rodriguez",
    email: "e.rodriguez@college.edu",
    phone: "+1 (555) 345-6789",
    institution: "State College",
    department: "Mathematics",
    designation: "Assistant Professor",
    isActivated: false,
    isPrimeMember: false,
    joinedDate: "2025-01-08",
    researchAreas: ["Applied Mathematics", "Statistics", "Data Analysis"],
    publications: [],
    conferences: [],
    sdgContributions: [],
    stats: {
      publications: 0,
      conferences: 0,
      workshops: 0,
      citations: 0,
    },
  },
}

export default async function FacultyProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const faculty = facultyData[id]

  if (!faculty) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h1 className="text-2xl font-bold">Faculty Not Found</h1>
        <p className="text-muted-foreground mt-2">The faculty member you're looking for doesn't exist.</p>
        <Button asChild className="mt-4">
          <Link href="/campus-partner/faculty">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Directory
          </Link>
        </Button>
      </div>
    )
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const sdgColors: Record<number, string> = {
    4: "bg-red-500",
    8: "bg-pink-600",
    9: "bg-orange-500",
    12: "bg-amber-600",
    17: "bg-blue-800",
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/campus-partner/faculty">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Directory
          </Link>
        </Button>
      </div>

      {/* Profile Header Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={faculty.avatar || "/placeholder.svg"} />
              <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                {getInitials(faculty.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold">{faculty.name}</h1>
                    {faculty.isActivated ? (
                      <Badge className="gap-1 bg-green-600">
                        <CheckCircle className="h-3 w-3" />
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1 text-yellow-600 border-yellow-600">
                        <Clock className="h-3 w-3" />
                        Pending
                      </Badge>
                    )}
                    {faculty.isPrimeMember && (
                      <Badge className="gap-1 bg-amber-500">
                        <Award className="h-3 w-3" />
                        Prime Member
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground mt-1">{faculty.designation}</p>
                </div>
                <Button variant="outline" className="gap-2 bg-transparent">
                  <Mail className="h-4 w-4" />
                  Send Message
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{faculty.email}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span>{faculty.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building className="h-4 w-4" />
                  <span>{faculty.institution}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <GraduationCap className="h-4 w-4" />
                  <span>{faculty.department}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {faculty.researchAreas.map((area, index) => (
                  <Badge key={index} variant="secondary">
                    {area}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Publications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold">{faculty.stats.publications}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Conferences</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold">{faculty.stats.conferences}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Workshops</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-purple-600" />
              <div className="text-2xl font-bold">{faculty.stats.workshops}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Citations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600" />
              <div className="text-2xl font-bold">{faculty.stats.citations}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabbed Content */}
      <Tabs defaultValue="publications" className="space-y-4">
        <TabsList>
          <TabsTrigger value="publications">Publications</TabsTrigger>
          <TabsTrigger value="conferences">Conferences</TabsTrigger>
          <TabsTrigger value="sdg">SDG Contributions</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="publications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Publications</CardTitle>
              <CardDescription>Research papers and journal articles</CardDescription>
            </CardHeader>
            <CardContent>
              {faculty.publications.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Journal/Conference</TableHead>
                      <TableHead>Year</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Citations</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {faculty.publications.map((pub) => (
                      <TableRow key={pub.id}>
                        <TableCell className="font-medium max-w-md">{pub.title}</TableCell>
                        <TableCell>{pub.journal}</TableCell>
                        <TableCell>{pub.year}</TableCell>
                        <TableCell>
                          <Badge variant={pub.type === "Journal" ? "default" : "secondary"}>{pub.type}</Badge>
                        </TableCell>
                        <TableCell className="text-right">{pub.citations}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No publications yet</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conferences" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Conference Participation</CardTitle>
              <CardDescription>Conferences attended and presentations given</CardDescription>
            </CardHeader>
            <CardContent>
              {faculty.conferences.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Conference</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {faculty.conferences.map((conf) => (
                      <TableRow key={conf.id}>
                        <TableCell className="font-medium">{conf.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{conf.role}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Globe className="h-3 w-3 text-muted-foreground" />
                            {conf.location}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            {new Date(conf.date).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No conference participation yet</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sdg" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>SDG Contributions</CardTitle>
              <CardDescription>Research aligned with UN Sustainable Development Goals</CardDescription>
            </CardHeader>
            <CardContent>
              {faculty.sdgContributions.length > 0 ? (
                <div className="space-y-4">
                  {faculty.sdgContributions.map((sdg) => (
                    <div key={sdg.sdg} className="flex items-center gap-4">
                      <div
                        className={`flex items-center justify-center h-12 w-12 rounded-lg text-white font-bold ${sdgColors[sdg.sdg] || "bg-gray-500"}`}
                      >
                        {sdg.sdg}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">
                            SDG {sdg.sdg}: {sdg.title}
                          </span>
                          <span className="text-sm text-muted-foreground">{sdg.count} contributions</span>
                        </div>
                        <Progress value={(sdg.count / 15) * 100} className="h-2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No SDG contributions recorded yet</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest engagements and participation</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-4 pb-4 border-b">
                  <div className="flex items-center justify-center h-8 w-8 rounded-full bg-green-100 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-medium">Joined IFERP Campus Partner Program</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(faculty.joinedDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                {faculty.isPrimeMember && (
                  <div className="flex items-start gap-4 pb-4 border-b">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-amber-100 text-amber-600">
                      <Award className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium">Upgraded to Prime Membership</p>
                      <p className="text-sm text-muted-foreground">Unlocked premium benefits and features</p>
                    </div>
                  </div>
                )}
                {faculty.publications.length > 0 && (
                  <div className="flex items-start gap-4 pb-4 border-b">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-100 text-blue-600">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium">Published: {faculty.publications[0].title}</p>
                      <p className="text-sm text-muted-foreground">
                        {faculty.publications[0].journal}, {faculty.publications[0].year}
                      </p>
                    </div>
                  </div>
                )}
                {faculty.conferences.length > 0 && (
                  <div className="flex items-start gap-4">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-purple-100 text-purple-600">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium">Attended: {faculty.conferences[0].name}</p>
                      <p className="text-sm text-muted-foreground">
                        {faculty.conferences[0].role} at {faculty.conferences[0].location}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
