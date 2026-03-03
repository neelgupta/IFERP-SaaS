"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Camera, Mail, Phone, MapPin, Globe, Linkedin, Twitter, Award } from "lucide-react"

export default function ProfilePage() {
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)

  const profile = {
    name: "Dr. Sarah Johnson",
    title: "Professor of Computer Science",
    institution: "Tech University",
    department: "Computer Science & Engineering",
    email: "sarah.johnson@university.edu",
    phone: "+1 (555) 123-4567",
    location: "San Francisco, CA, USA",
    website: "https://sarahjohnson.edu",
    linkedin: "linkedin.com/in/sarahjohnson",
    twitter: "@sarahjohnson_ai",
    bio: "Specializing in Artificial Intelligence, Machine Learning, and Natural Language Processing. Passionate about education and advancing AI research.",
    researchInterests: ["Artificial Intelligence", "Machine Learning", "Natural Language Processing", "Deep Learning"],
    expertise: ["Neural Networks", "Transformer Models", "Computer Vision", "Educational Technology"],
  }

  const handleSave = () => {
    toast({
      title: "Profile Updated",
      description: "Your profile has been updated successfully.",
    })
    setIsEditing(false)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="text-muted-foreground">Manage your professional profile</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Avatar className="h-24 w-24">
                  <AvatarImage src="/placeholder.svg" alt={profile.name} />
                  <AvatarFallback className="text-2xl">SJ</AvatarFallback>
                </Avatar>
                <Button size="icon" variant="secondary" className="absolute bottom-0 right-0 h-8 w-8 rounded-full">
                  <Camera className="h-4 w-4" />
                </Button>
              </div>
              <div>
                <h2 className="text-2xl font-bold">{profile.name}</h2>
                <p className="text-muted-foreground">{profile.title}</p>
                <p className="text-sm text-muted-foreground">
                  {profile.department} • {profile.institution}
                </p>
              </div>
            </div>
            {!isEditing ? (
              <Button onClick={() => setIsEditing(true)}>Edit Profile</Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsEditing(false)} className="bg-transparent">
                  Cancel
                </Button>
                <Button onClick={handleSave}>Save Changes</Button>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      <Tabs defaultValue="basic">
        <TabsList>
          <TabsTrigger value="basic">Basic Information</TabsTrigger>
          <TabsTrigger value="research">Research & Expertise</TabsTrigger>
          <TabsTrigger value="social">Social Links</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>Your contact details and location</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" defaultValue={profile.email} />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone</Label>
                      <Input id="phone" type="tel" defaultValue={profile.phone} />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input id="location" defaultValue={profile.location} />
                  </div>
                  <div>
                    <Label htmlFor="website">Website</Label>
                    <Input id="website" type="url" defaultValue={profile.website} />
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{profile.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{profile.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{profile.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <a href={profile.website} className="text-blue-600 hover:underline">
                      {profile.website}
                    </a>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Bio</CardTitle>
              <CardDescription>Tell us about yourself</CardDescription>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <Textarea defaultValue={profile.bio} rows={4} />
              ) : (
                <p className="text-sm leading-relaxed">{profile.bio}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="research" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Research Interests</CardTitle>
              <CardDescription>Your primary research areas</CardDescription>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <Input defaultValue={profile.researchInterests.join(", ")} placeholder="Comma separated interests" />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile.researchInterests.map((interest, idx) => (
                    <Badge key={idx} variant="secondary" className="gap-1">
                      <Award className="h-3 w-3" />
                      {interest}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Areas of Expertise</CardTitle>
              <CardDescription>Your specialized knowledge and skills</CardDescription>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <Input defaultValue={profile.expertise.join(", ")} placeholder="Comma separated areas" />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile.expertise.map((area, idx) => (
                    <Badge key={idx} variant="outline">
                      {area}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="social" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Social Media & Professional Networks</CardTitle>
              <CardDescription>Connect your professional profiles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <>
                  <div>
                    <Label htmlFor="linkedin">LinkedIn</Label>
                    <Input id="linkedin" defaultValue={profile.linkedin} placeholder="linkedin.com/in/yourprofile" />
                  </div>
                  <div>
                    <Label htmlFor="twitter">Twitter</Label>
                    <Input id="twitter" defaultValue={profile.twitter} placeholder="@yourusername" />
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Linkedin className="h-4 w-4 text-blue-600" />
                    <a href={`https://${profile.linkedin}`} className="text-blue-600 hover:underline">
                      {profile.linkedin}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Twitter className="h-4 w-4 text-blue-400" />
                    <a
                      href={`https://twitter.com/${profile.twitter.replace("@", "")}`}
                      className="text-blue-600 hover:underline"
                    >
                      {profile.twitter}
                    </a>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
