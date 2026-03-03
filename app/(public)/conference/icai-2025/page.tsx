"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Calendar, MapPin, Users, Clock, ArrowRight, CheckCircle2, Mic2, Award, Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const CONFERENCE_DETAILS = {
  name: "ICAI 2025",
  fullName: "International Conference on Artificial Intelligence",
  tagline: "Shaping the Future of AI Research",
  date: "August 15-17, 2025",
  location: "Singapore",
  venue: "Marina Bay Sands Convention Centre",
}

const HIGHLIGHTS = [
  { icon: Mic2, title: "50+ Speakers", description: "World-renowned AI researchers and industry leaders" },
  { icon: Users, title: "1000+ Attendees", description: "Connect with peers from 50+ countries" },
  { icon: Award, title: "Best Paper Awards", description: "Recognition for outstanding research contributions" },
  { icon: Globe, title: "Hybrid Event", description: "Join in-person or virtually from anywhere" },
]

const TRACKS = [
  "Machine Learning & Deep Learning",
  "Natural Language Processing",
  "Computer Vision & Robotics",
  "AI Ethics & Responsible AI",
  "Healthcare & Medical AI",
  "AI for Sustainability",
]

export default function ConferenceLandingPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    institution: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.email || !formData.firstName || !formData.lastName) {
      return
    }

    setIsSubmitting(true)

    // Simulate API call to capture lead
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Redirect to verify email page
    router.push(`/verify-email?email=${encodeURIComponent(formData.email)}`)
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-[#0a0a0a]/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white rounded flex items-center justify-center">
                <span className="text-black text-xs font-bold">IF</span>
              </div>
              <span className="font-semibold text-lg">{CONFERENCE_DETAILS.name}</span>
            </div>
            <nav className="hidden md:flex items-center gap-6 text-sm text-gray-400">
              <a href="#about" className="hover:text-white transition-colors">
                About
              </a>
              <a href="#tracks" className="hover:text-white transition-colors">
                Tracks
              </a>
              <a href="#register" className="hover:text-white transition-colors">
                Register
              </a>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <a href="/login" className="text-sm text-gray-400 hover:text-white transition-colors">
              Login
            </a>
            <Button
              size="sm"
              className="bg-white text-black hover:bg-gray-200"
              onClick={() => document.getElementById("register")?.scrollIntoView({ behavior: "smooth" })}
            >
              Register Now
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:pt-40 md:pb-32">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-500/10 via-transparent to-transparent" />
        <div className="container mx-auto px-4 relative">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-sm mb-8">
              <Calendar className="w-4 h-4" />
              <span>{CONFERENCE_DETAILS.date}</span>
              <span className="text-gray-500">|</span>
              <MapPin className="w-4 h-4" />
              <span>{CONFERENCE_DETAILS.location}</span>
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 text-balance">
              {CONFERENCE_DETAILS.fullName}
            </h1>

            <p className="text-xl md:text-2xl text-gray-400 mb-10 max-w-2xl mx-auto text-balance">
              {CONFERENCE_DETAILS.tagline}. Join leading researchers, practitioners, and innovators at the premier AI
              conference of the year.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                size="lg"
                className="bg-white text-black hover:bg-gray-200 text-base px-8"
                onClick={() => document.getElementById("register")?.scrollIntoView({ behavior: "smooth" })}
              >
                Register Interest
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 text-base px-8 bg-transparent"
              >
                Submit Paper
              </Button>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-3xl mx-auto text-center">
            <div>
              <div className="text-3xl md:text-4xl font-bold">3</div>
              <div className="text-sm text-gray-500 mt-1">Days</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold">50+</div>
              <div className="text-sm text-gray-500 mt-1">Speakers</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold">6</div>
              <div className="text-sm text-gray-500 mt-1">Tracks</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold">1000+</div>
              <div className="text-sm text-gray-500 mt-1">Attendees</div>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights Section */}
      <section id="about" className="py-20 border-t border-white/10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Attend ICAI 2025?</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Experience cutting-edge research presentations, hands-on workshops, and unparalleled networking
              opportunities.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {HIGHLIGHTS.map((item, index) => (
              <div
                key={index}
                className="p-6 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors"
              >
                <item.icon className="w-10 h-10 text-blue-400 mb-4" />
                <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                <p className="text-sm text-gray-400">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tracks Section */}
      <section id="tracks" className="py-20 border-t border-white/10">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Conference Tracks</h2>
              <p className="text-gray-400 mb-8">
                Submit your research to one of our six specialized tracks, each led by distinguished program chairs.
              </p>
              <div className="space-y-3">
                {TRACKS.map((track, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0" />
                    <span>{track}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-2xl p-8 border border-white/10">
              <div className="flex items-center gap-3 mb-6">
                <Clock className="w-6 h-6 text-yellow-400" />
                <span className="text-yellow-400 font-medium">Important Dates</span>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-3 border-b border-white/10">
                  <span className="text-gray-400">Paper Submission Deadline</span>
                  <span className="font-medium">March 15, 2025</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/10">
                  <span className="text-gray-400">Notification of Acceptance</span>
                  <span className="font-medium">May 1, 2025</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/10">
                  <span className="text-gray-400">Camera-Ready Deadline</span>
                  <span className="font-medium">June 15, 2025</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-gray-400">Conference Dates</span>
                  <span className="font-medium">Aug 15-17, 2025</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Registration Form Section */}
      <section id="register" className="py-20 border-t border-white/10">
        <div className="container mx-auto px-4">
          <div className="max-w-xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Register Your Interest</h2>
              <p className="text-gray-400">
                Be the first to receive updates about ICAI 2025 including call for papers, early bird registration, and
                speaker announcements.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 bg-white/5 border border-white/10 rounded-2xl p-8">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-gray-300">
                    First Name *
                  </Label>
                  <Input
                    id="firstName"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-white/40"
                    placeholder="John"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-gray-300">
                    Last Name *
                  </Label>
                  <Input
                    id="lastName"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-white/40"
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-300">
                  Email Address *
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-white/40"
                  placeholder="john.doe@university.edu"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="institution" className="text-gray-300">
                  Institution / Organization
                </Label>
                <Input
                  id="institution"
                  value={formData.institution}
                  onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 focus:border-white/40"
                  placeholder="MIT, Stanford, Google Research, etc."
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="w-full bg-white text-black hover:bg-gray-200 font-medium"
              >
                {isSubmitting ? "Submitting..." : "Register Interest"}
                {!isSubmitting && <ArrowRight className="w-4 h-4 ml-2" />}
              </Button>

              <p className="text-xs text-gray-500 text-center">
                By registering, you agree to receive email communications about ICAI 2025. You can unsubscribe at any
                time.
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-white/10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-white rounded flex items-center justify-center">
                <span className="text-black text-[10px] font-bold">IF</span>
              </div>
              <span className="text-sm text-gray-400">Powered by IFERP</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-400">
              <a href="#" className="hover:text-white transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="hover:text-white transition-colors">
                Terms of Service
              </a>
              <a href="#" className="hover:text-white transition-colors">
                Contact
              </a>
            </div>
            <div className="text-sm text-gray-500">© 2025 ICAI. All rights reserved.</div>
          </div>
        </div>
      </footer>
    </div>
  )
}
