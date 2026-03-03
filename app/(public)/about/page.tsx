import Link from "next/link"

export const metadata = {
  title: "About Us | CMS",
  description: "About the Conference Management System",
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">About Us</h1>
        
        <div className="prose prose-neutral dark:prose-invert max-w-none">
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Our Mission</h2>
            <p className="text-muted-foreground mb-4">
              The Conference Management System (CMS) is dedicated to simplifying the academic conference submission and review process. We provide a comprehensive platform that connects researchers, reviewers, and conference organizers worldwide.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">What We Do</h2>
            <p className="text-muted-foreground mb-4">
              Our platform offers:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Streamlined paper submission with AI-powered metadata extraction</li>
              <li>Efficient peer review management</li>
              <li>Automated certificate generation</li>
              <li>Conference registration and pass management</li>
              <li>Comprehensive analytics and reporting</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Our Partner</h2>
            <p className="text-muted-foreground mb-4">
              This platform is developed in partnership with IFERP (Institute for Engineering Research and Publication), a leading organization in promoting academic excellence and research dissemination globally.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Features</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">Smart Submissions</h3>
                <p className="text-sm text-muted-foreground">
                  AI-powered paper analysis automatically extracts authors, abstracts, and keywords from your manuscripts.
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">Review Management</h3>
                <p className="text-sm text-muted-foreground">
                  Assign reviewers, track progress, and manage the entire peer review workflow efficiently.
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">Certificate Generation</h3>
                <p className="text-sm text-muted-foreground">
                  Automatically generate and distribute certificates for presenters, participants, and reviewers.
                </p>
              </div>
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold mb-2">Multi-Conference Support</h3>
                <p className="text-sm text-muted-foreground">
                  Manage multiple conferences from a single dashboard with organization-level controls.
                </p>
              </div>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Contact Us</h2>
            <p className="text-muted-foreground mb-4">
              Have questions or feedback? We'd love to hear from you.
            </p>
            <ul className="text-muted-foreground space-y-2">
              <li>Email: <a href="mailto:support@iferp.in" className="text-primary hover:underline">support@iferp.in</a></li>
              <li>Website: <a href="https://iferp.in" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">iferp.in</a></li>
            </ul>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t">
          <Link href="/" className="text-primary hover:underline">
            &larr; Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
