"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/components/icons"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function InboxPage() {
  const messages = [
    {
      id: "1",
      from: "IFERP Support",
      subject: "Welcome to Campus Partner Program",
      preview: "Thank you for joining our campus partner program. Here's what you need to know...",
      date: "Jan 15, 2025",
      read: true,
      important: false,
    },
    {
      id: "2",
      from: "Partnership Team",
      subject: "New Conference Opportunity",
      preview: "We're excited to announce a new international conference...",
      date: "Jan 14, 2025",
      read: false,
      important: true,
    },
    {
      id: "3",
      from: "Billing Department",
      subject: "Trial Period Ending Soon",
      preview: "Your trial period will end in 10 days. Upgrade now to continue...",
      date: "Jan 12, 2025",
      read: false,
      important: true,
    },
    {
      id: "4",
      from: "Event Coordinator",
      subject: "Upcoming Faculty Workshop",
      preview: "Reminder about the faculty development workshop scheduled for...",
      date: "Jan 10, 2025",
      read: true,
      important: false,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inbox</h1>
          <p className="text-muted-foreground mt-1">Messages and communications</p>
        </div>
        <Button>
          <Icons.send className="mr-2 h-4 w-4" />
          Compose
        </Button>
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <Input placeholder="Search messages..." className="max-w-sm" />
        </div>
        <Button variant="outline">
          <Icons.search className="mr-2 h-4 w-4" />
          Search
        </Button>
      </div>

      <Tabs defaultValue="all" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all">
            All{" "}
            <Badge variant="secondary" className="ml-2">
              4
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="unread">
            Unread{" "}
            <Badge variant="secondary" className="ml-2">
              2
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="important">Important</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex items-start gap-4 p-4 hover:bg-accent cursor-pointer ${!message.read ? "bg-muted/30" : ""}`}
                  >
                    <div className="rounded-lg bg-primary/10 p-2 flex-shrink-0">
                      <Icons.mail className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={`font-medium ${!message.read ? "font-bold" : ""}`}>{message.from}</p>
                        {message.important && (
                          <Badge variant="destructive" className="text-xs">
                            Important
                          </Badge>
                        )}
                        {!message.read && <div className="h-2 w-2 rounded-full bg-blue-600" />}
                      </div>
                      <p className={`text-sm ${!message.read ? "font-semibold" : ""}`}>{message.subject}</p>
                      <p className="text-sm text-muted-foreground truncate">{message.preview}</p>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{message.date}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="unread">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {messages
                  .filter((m) => !m.read)
                  .map((message) => (
                    <div
                      key={message.id}
                      className="flex items-start gap-4 p-4 hover:bg-accent cursor-pointer bg-muted/30"
                    >
                      <div className="rounded-lg bg-primary/10 p-2 flex-shrink-0">
                        <Icons.mail className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold">{message.from}</p>
                          {message.important && (
                            <Badge variant="destructive" className="text-xs">
                              Important
                            </Badge>
                          )}
                          <div className="h-2 w-2 rounded-full bg-blue-600" />
                        </div>
                        <p className="text-sm font-semibold">{message.subject}</p>
                        <p className="text-sm text-muted-foreground truncate">{message.preview}</p>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{message.date}</span>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="important">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {messages
                  .filter((m) => m.important)
                  .map((message) => (
                    <div key={message.id} className="flex items-start gap-4 p-4 hover:bg-accent cursor-pointer">
                      <div className="rounded-lg bg-orange-100 p-2 flex-shrink-0">
                        <Icons.bell className="h-4 w-4 text-orange-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`font-medium ${!message.read ? "font-bold" : ""}`}>{message.from}</p>
                          <Badge variant="destructive" className="text-xs">
                            Important
                          </Badge>
                        </div>
                        <p className={`text-sm ${!message.read ? "font-semibold" : ""}`}>{message.subject}</p>
                        <p className="text-sm text-muted-foreground truncate">{message.preview}</p>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{message.date}</span>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
