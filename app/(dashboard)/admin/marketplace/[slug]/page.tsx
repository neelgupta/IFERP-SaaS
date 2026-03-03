import { notFound } from "next/navigation"
import Link from "next/link"
import { getModuleDetailBySlug } from "@/lib/data/module-details"
import { ORGANIZATION_SUBSCRIPTIONS } from "@/lib/data/organization-subscriptions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft, Package, Check, Bell, Star, AlertCircle, ExternalLink, Calendar, Users, Award } from "lucide-react"
import Image from "next/image"

export default async function ModuleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const module = getModuleDetailBySlug(slug)

  if (!module) {
    notFound()
  }

  const orgSubscription = ORGANIZATION_SUBSCRIPTIONS[0]
  const isSubscribed = orgSubscription.subscribedModules.includes(module.id)
  const isIncluded = module.pricingModel === "INCLUDED"
  const isComingSoon = module.status === "PLANNING" || module.status === "COMING_SOON"

  return (
    <div className="min-h-screen bg-background">
      {/* Header with sticky CTA */}
      <div className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-8 py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" asChild>
              <Link href="/admin/marketplace" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Marketplace
              </Link>
            </Button>

            <div className="flex items-center gap-3">
              {isIncluded && (
                <Button size="lg" disabled>
                  Included in Your Plan
                </Button>
              )}
              {!isIncluded && isSubscribed && (
                <Button size="lg" variant="outline">
                  Manage Subscription
                </Button>
              )}
              {!isIncluded && !isSubscribed && !isComingSoon && <Button size="lg">Subscribe Now</Button>}
              {isComingSoon && (
                <Button size="lg" variant="outline" className="gap-2 bg-transparent">
                  <Bell className="h-4 w-4" />
                  Notify Me When Available
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="border-b bg-muted/30">
        <div className="container mx-auto px-8 py-12">
          <div className="max-w-4xl">
            <div className="flex items-start gap-6 mb-6">
              <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-primary/10 flex-shrink-0">
                <Package className="h-10 w-10 text-primary" />
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-4xl font-bold">{module.name}</h1>
                  {isSubscribed && !isIncluded && <Badge variant="default">Subscribed</Badge>}
                  {isIncluded && <Badge variant="secondary">Included</Badge>}
                  {!isSubscribed && !isIncluded && !isComingSoon && <Badge variant="outline">Available</Badge>}
                  {isComingSoon && <Badge variant="outline">Coming Soon</Badge>}
                </div>

                {module.pricingModel === "ADDON" && !isComingSoon && (
                  <div className="flex items-baseline gap-2 mb-4">
                    <span className="text-3xl font-bold text-green-600">${module.price}</span>
                    <span className="text-muted-foreground">/month</span>
                  </div>
                )}

                {isComingSoon && module.price === null && (
                  <div className="mb-4">
                    <span className="text-muted-foreground">Pricing to be determined</span>
                  </div>
                )}

                <p className="text-lg text-muted-foreground">{module.longDescription}</p>
              </div>
            </div>

            {isComingSoon && (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400">
                <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium mb-1">This module is currently in development</p>
                  <p className="text-sm">
                    {module.status === "PLANNING"
                      ? "We're gathering requirements and planning features. Share your feedback to help shape this module!"
                      : "Expected to launch soon. Sign up for notifications to be among the first to know when it's available."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-8 py-12">
        <Tabs defaultValue="overview" className="max-w-6xl">
          <TabsList className="mb-8">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="features">Features</TabsTrigger>
            <TabsTrigger value="pricing">Pricing</TabsTrigger>
            {module.testimonials.length > 0 && <TabsTrigger value="reviews">Reviews</TabsTrigger>}
            <TabsTrigger value="faq">FAQ</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-12">
            {/* What's Included */}
            {module.features.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold mb-6">What's Included</h2>
                <Card className="p-6">
                  <div className="grid md:grid-cols-2 gap-4">
                    {module.features.map((feature, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </section>
            )}

            {/* Screenshots */}
            {module.screenshots.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold mb-6">Screenshots</h2>
                <div className="grid md:grid-cols-3 gap-4">
                  {module.screenshots.map((screenshot, index) => (
                    <Card key={index} className="overflow-hidden">
                      <Image
                        src={screenshot || "/placeholder.svg"}
                        alt={`${module.name} screenshot ${index + 1}`}
                        width={600}
                        height={400}
                        className="w-full h-auto"
                      />
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Use Cases */}
            {module.useCases.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold mb-6">Use Cases</h2>
                <Card className="p-6">
                  <ul className="space-y-3">
                    {module.useCases.map((useCase, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <Award className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>{useCase}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            )}

            {/* Target Audience */}
            <section>
              <h2 className="text-2xl font-bold mb-6">Who is this for?</h2>
              <Card className="p-6">
                <div className="flex items-start gap-4">
                  <Users className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                  <p className="text-lg">{module.targetAudience}</p>
                </div>
              </Card>
            </section>

            {/* Requirements */}
            {module.requirements.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold mb-6">Requirements</h2>
                <Card className="p-6">
                  <ul className="space-y-2">
                    {module.requirements.map((requirement, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>{requirement}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            )}

            {/* Roadmap for coming soon modules */}
            {module.roadmap && module.roadmap.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold mb-6">Development Roadmap</h2>
                <Card className="p-6">
                  <ul className="space-y-3">
                    {module.roadmap.map((item, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <Calendar className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            )}
          </TabsContent>

          {/* Features Tab */}
          <TabsContent value="features" className="space-y-8">
            {module.featureCategories && module.featureCategories.length > 0 ? (
              module.featureCategories.map((category, index) => (
                <section key={index}>
                  <h2 className="text-2xl font-bold mb-4">{category.category}</h2>
                  <Card className="p-6">
                    <div className="space-y-6">
                      {category.features.map((feature, featureIndex) => (
                        <div key={featureIndex} className="flex items-start gap-4">
                          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 flex-shrink-0">
                            <Check className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold mb-1">{feature.name}</h3>
                            <p className="text-sm text-muted-foreground">{feature.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </section>
              ))
            ) : (
              <Card className="p-12">
                <div className="text-center">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Detailed features coming soon</h3>
                  <p className="text-sm text-muted-foreground">
                    We're still defining the features for this module. Check back later for updates.
                  </p>
                </div>
              </Card>
            )}
          </TabsContent>

          {/* Pricing Tab */}
          <TabsContent value="pricing" className="space-y-8">
            <div className="grid md:grid-cols-2 gap-6">
              {module.pricingModel === "INCLUDED" ? (
                <Card className="p-8">
                  <Badge className="mb-4" variant="secondary">
                    Included
                  </Badge>
                  <h3 className="text-2xl font-bold mb-2">Included in All Plans</h3>
                  <p className="text-muted-foreground mb-6">
                    This module is included with your subscription at no additional cost.
                  </p>
                  <ul className="space-y-2 mb-6">
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-primary mt-0.5" />
                      <span>All features included</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-primary mt-0.5" />
                      <span>No additional charges</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-primary mt-0.5" />
                      <span>Email support</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-primary mt-0.5" />
                      <span>Regular updates</span>
                    </li>
                  </ul>
                  <Button className="w-full" disabled>
                    Already Active
                  </Button>
                </Card>
              ) : module.pricingModel === "ADDON" && !isComingSoon ? (
                <>
                  <Card className="p-8">
                    <Badge className="mb-4">Monthly</Badge>
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="text-4xl font-bold">${module.price}</span>
                      <span className="text-muted-foreground">/month</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-6">
                      Billed monthly • Cancel anytime • 14-day free trial
                    </p>
                    <ul className="space-y-2 mb-6">
                      <li className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5" />
                        <span>All features included</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5" />
                        <span>Unlimited usage</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5" />
                        <span>Email support</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5" />
                        <span>Regular updates</span>
                      </li>
                    </ul>
                    {isSubscribed ? (
                      <Button className="w-full bg-transparent" variant="outline">
                        Manage Subscription
                      </Button>
                    ) : (
                      <Button className="w-full">Start Free Trial</Button>
                    )}
                  </Card>

                  <Card className="p-8 border-primary">
                    <div className="flex items-center gap-2 mb-4">
                      <Badge>Annual</Badge>
                      <Badge variant="secondary">Save 20%</Badge>
                    </div>
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="text-4xl font-bold">${Math.floor((module.price! * 12 * 0.8) / 12)}</span>
                      <span className="text-muted-foreground">/month</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Billed annually at ${module.price! * 12 * 0.8}</p>
                    <p className="text-sm text-green-600 mb-6">Save ${module.price! * 12 * 0.2} per year</p>
                    <ul className="space-y-2 mb-6">
                      <li className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5" />
                        <span>All features included</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5" />
                        <span>Unlimited usage</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5" />
                        <span>Priority support</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-primary mt-0.5" />
                        <span>Early access to features</span>
                      </li>
                    </ul>
                    {isSubscribed ? (
                      <Button className="w-full bg-transparent" variant="outline">
                        Switch to Annual
                      </Button>
                    ) : (
                      <Button className="w-full">Subscribe Annually</Button>
                    )}
                  </Card>
                </>
              ) : (
                <Card className="p-8">
                  <Badge className="mb-4" variant="outline">
                    Coming Soon
                  </Badge>
                  <h3 className="text-2xl font-bold mb-2">Pricing To Be Announced</h3>
                  <p className="text-muted-foreground mb-6">
                    We're still finalizing the pricing for this module. Sign up to be notified when pricing is
                    available.
                  </p>
                  <Button className="w-full gap-2 bg-transparent" variant="outline">
                    <Bell className="h-4 w-4" />
                    Notify Me
                  </Button>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Reviews Tab */}
          {module.testimonials.length > 0 && (
            <TabsContent value="reviews" className="space-y-8">
              <div className="flex items-center gap-4 mb-8">
                <div className="flex items-center gap-2">
                  <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
                  <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
                  <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
                  <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
                  <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
                </div>
                <span className="text-2xl font-bold">4.9/5</span>
                <span className="text-muted-foreground">({module.testimonials.length} reviews)</span>
              </div>

              <div className="grid gap-6">
                {module.testimonials.map((testimonial, index) => (
                  <Card key={index} className="p-6">
                    <div className="flex items-start gap-2 mb-4">
                      <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                      <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                      <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                      <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                      <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    </div>
                    <p className="text-lg mb-4">"{testimonial.quote}"</p>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary font-semibold">
                        {testimonial.author
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </div>
                      <div>
                        <p className="font-semibold">{testimonial.author}</p>
                        <p className="text-sm text-muted-foreground">
                          {testimonial.role} • {testimonial.organization}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </TabsContent>
          )}

          {/* FAQ Tab */}
          <TabsContent value="faq" className="space-y-4">
            {module.faqs.map((faq, index) => (
              <Card key={index} className="p-6">
                <h3 className="font-semibold text-lg mb-2">{faq.question}</h3>
                <p className="text-muted-foreground">{faq.answer}</p>
              </Card>
            ))}

            <Card className="p-6 bg-muted/50">
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 flex-shrink-0">
                  <ExternalLink className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold mb-2">Still have questions?</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Contact our sales team for a personalized demo and answers to your specific questions.
                  </p>
                  <Button variant="outline">Contact Sales</Button>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
