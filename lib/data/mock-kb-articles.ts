import type { KBArticle, KBCategory } from "@/lib/types/support"

export const MOCK_KB_CATEGORIES: KBCategory[] = [
  {
    id: "cat_getting_started",
    name: "Getting Started",
    slug: "getting-started",
    description: "Learn the basics of using the platform",
    icon: "Rocket",
    order: 1,
  },
  {
    id: "cat_conference_mgmt",
    name: "Conference Management",
    slug: "conference-management",
    description: "Everything about organizing and managing conferences",
    icon: "Calendar",
    order: 2,
  },
  {
    id: "cat_billing",
    name: "Billing & Subscriptions",
    slug: "billing",
    description: "Manage your subscription, payments, and invoices",
    icon: "CreditCard",
    order: 3,
  },
  {
    id: "cat_modules",
    name: "Modules",
    slug: "modules",
    description: "Guides for each platform module",
    icon: "Package",
    order: 4,
  },
  {
    id: "cat_troubleshooting",
    name: "Troubleshooting",
    slug: "troubleshooting",
    description: "Common issues and how to fix them",
    icon: "Wrench",
    order: 5,
  },
]

export const MOCK_KB_ARTICLES: KBArticle[] = [
  {
    id: "article_1",
    title: "Platform Overview",
    slug: "platform-overview",
    categoryId: "cat_getting_started",
    content: `# Platform Overview

Welcome to the Conference Management System! This guide will help you understand the key features and capabilities of the platform.

## Key Features

- **Multi-tenant Architecture**: Each organization has its own isolated workspace
- **Conference Management**: Create and manage conferences with full lifecycle support
- **Paper Submission System**: Accept and review paper submissions
- **Payment Integration**: Multiple payment gateway support
- **Modular Design**: Add functionality through modules

## Getting Started

1. Create your organization account
2. Choose a subscription plan
3. Set up your first conference
4. Invite team members
5. Configure payment settings

For detailed guides, explore the other articles in this knowledge base.`,
    excerpt: "Learn about the key features and capabilities of the Conference Management System.",
    isPublished: true,
    viewCount: 245,
    helpfulCount: 42,
    notHelpfulCount: 3,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "article_2",
    title: "Creating Your First Conference",
    slug: "creating-your-first-conference",
    categoryId: "cat_getting_started",
    content: `# Creating Your First Conference

This step-by-step guide will walk you through creating your first conference.

## Step 1: Navigate to Conferences

From your dashboard, click on "Conferences" in the sidebar, then click the "Create Conference" button.

## Step 2: Basic Information

Fill in the basic details:
- **Conference Name**: Give your conference a clear, descriptive name
- **Abbreviation**: A short version (e.g., ICML 2025)
- **Dates**: Start and end dates for the conference
- **Location**: Physical location or "Virtual"

## Step 3: Configure Submission Settings

Set up how papers will be submitted:
- Abstract submission deadline
- Full paper submission deadline
- Review deadline
- Acceptance criteria

## Step 4: Invite Reviewers

Add reviewers who will evaluate submissions. You can:
- Add reviewers individually by email
- Import a CSV list
- Invite reviewers to sign up themselves

## Step 5: Publish

Once everything is configured, click "Publish" to make your conference live and start accepting submissions.`,
    excerpt: "Step-by-step guide to setting up your first conference on the platform.",
    isPublished: true,
    viewCount: 189,
    helpfulCount: 38,
    notHelpfulCount: 2,
    createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "article_3",
    title: "Understanding Plans and Pricing",
    slug: "understanding-plans",
    categoryId: "cat_billing",
    content: `# Understanding Plans and Pricing

Our platform offers three subscription tiers to match your needs.

## Basic Plan - $49/month

Perfect for small conferences and getting started:
- 3 conferences per year
- 500 submissions
- 10 reviewers
- 5GB storage
- Email support

## Professional Plan - $149/month

For established conference organizers:
- 10 conferences per year
- 2,000 submissions
- 50 reviewers
- 50GB storage
- Priority support (24-hour response)

## Enterprise Plan - $499/month

For large organizations with multiple events:
- Unlimited conferences
- Unlimited submissions
- Unlimited reviewers
- 500GB storage
- Premium support (4-hour critical response)
- Dedicated account manager

## Add-on Modules

Enhance your subscription with optional modules:
- Campus Partner Module: $99/month
- Editorial Module: $79/month
- Event Manager Module: $89/month`,
    excerpt: "Compare subscription plans and understand pricing for your conference needs.",
    isPublished: true,
    viewCount: 312,
    helpfulCount: 55,
    notHelpfulCount: 7,
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "article_4",
    title: "Payment Issues and Troubleshooting",
    slug: "payment-troubleshooting",
    categoryId: "cat_troubleshooting",
    content: `# Payment Issues and Troubleshooting

Common payment problems and their solutions.

## Payment Failed

If your payment fails:

1. **Check card details**: Ensure card number, expiry, and CVV are correct
2. **Verify billing address**: Make sure the address matches your card
3. **Contact your bank**: Some banks block online payments by default
4. **Try a different card**: Use an alternative payment method

## Invoice Not Received

If you didn't receive your invoice:

1. Check your spam folder
2. Verify your email address in account settings
3. Download from the Billing section of your dashboard
4. Contact support if still not found

## Refund Requests

To request a refund:
1. Email billing@platform.com within 30 days
2. Include your invoice number
3. Explain the reason for refund
4. Refunds typically process within 5-7 business days

## Updating Payment Method

To update your payment details:
1. Go to Settings > Billing
2. Click "Update Payment Method"
3. Enter new card details
4. Click "Save"`,
    excerpt: "Resolve common payment and billing issues quickly.",
    isPublished: true,
    viewCount: 156,
    helpfulCount: 28,
    notHelpfulCount: 5,
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "article_5",
    title: "Campus Partner Module Guide",
    slug: "campus-partner-module",
    categoryId: "cat_modules",
    content: `# Campus Partner Module Guide

The Campus Partner module enables universities and research institutions to collaborate on conferences.

## What is Campus Partner?

This module allows multiple academic institutions to:
- Co-host conferences
- Share reviewer pools
- Split revenue from conference fees
- Manage joint submissions

## Setup

1. Subscribe to the Campus Partner module from your dashboard
2. Invite partner institutions by email
3. Define revenue sharing terms (can be customized)
4. Set up shared resources (reviewers, facilities)

## Benefits

- **Cost Sharing**: Split conference expenses
- **Wider Reach**: Leverage partner networks for submissions
- **Resource Pooling**: Share reviewers and expertise
- **Brand Building**: Co-branding opportunities

## Pricing

The Campus Partner module costs $99/month and can be shared among all partner institutions.`,
    excerpt: "Learn how to use the Campus Partner module for collaborative conference management.",
    isPublished: true,
    viewCount: 87,
    helpfulCount: 15,
    notHelpfulCount: 1,
    createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "article_6",
    title: "Draft: New Feature - AI Paper Matching",
    slug: "ai-paper-matching",
    categoryId: "cat_conference_mgmt",
    content: `# AI Paper Matching (Coming Soon)

This feature is currently in development and will be released in Q2 2025.

## Overview

AI-powered reviewer matching will automatically:
- Analyze paper abstracts and keywords
- Match with reviewer expertise
- Suggest optimal reviewer assignments
- Balance reviewer workload

Stay tuned for updates!`,
    excerpt: "Upcoming AI-powered feature for matching papers with the right reviewers.",
    isPublished: false, // Draft article
    viewCount: 0,
    helpfulCount: 0,
    notHelpfulCount: 0,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
]
