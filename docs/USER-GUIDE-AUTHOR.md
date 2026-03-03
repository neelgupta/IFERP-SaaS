# Author User Guide

This guide explains how to use the Conference Management System as an Author.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Dashboard Overview](#dashboard-overview)
3. [Submitting a Paper](#submitting-a-paper)
4. [Managing Submissions](#managing-submissions)
5. [Responding to Reviews](#responding-to-reviews)
6. [Camera-Ready Submission](#camera-ready-submission)
7. [Registration & Payment](#registration--payment)
8. [Conference Day](#conference-day)

---

## Getting Started

### Creating an Account

1. Go to `/signup`
2. Enter your details:
   - First Name
   - Last Name
   - Email Address
3. Click "Create Account"
4. Check your email for verification code
5. Enter the 6-digit code to verify your account

### Logging In

1. Go to `/login`
2. Enter your email address
3. Click "Send Code"
4. Enter the 6-digit OTP from your email
5. You'll be redirected to your dashboard

### Demo Mode

For testing without an account:
- Email: `author@example.com`
- OTP Code: `123456`

---

## Dashboard Overview

Your dashboard (`/dashboard`) shows:

| Section | Description |
|---------|-------------|
| **Overview Stats** | Total submissions, pending reviews, accepted papers |
| **Recent Submissions** | Quick access to your papers |
| **Upcoming Deadlines** | Important dates for your conferences |
| **Notifications** | System alerts and updates |

---

## Submitting a Paper

### Step 1: Start New Submission

1. Click "New Submission" from dashboard or go to `/submissions/new`
2. Select the target conference
3. Choose submission type:
   - **Full Paper**: Complete research paper (8-12 pages)
   - **Short Paper**: Brief contribution (4-6 pages)
   - **Poster**: Visual presentation
   - **Demo**: Software/tool demonstration

### Step 2: Select Track

Choose the most relevant track for your paper:
- Machine Learning
- Computer Vision
- Natural Language Processing
- etc.

### Step 3: Enter Paper Details

| Field | Requirements |
|-------|-------------|
| **Title** | Clear, descriptive title (max 200 characters) |
| **Abstract** | 150-300 words summarizing your work |
| **Keywords** | 3-5 keywords separated by commas |

### Step 4: Add Co-Authors

For each co-author, provide:
- Email address
- First and last name
- Affiliation
- Country
- Mark corresponding author

### Step 5: Upload Files

| File Type | Format | Max Size |
|-----------|--------|----------|
| Manuscript | PDF | 50 MB |
| Supplementary | ZIP | 100 MB |

**Important**: Ensure your PDF is anonymized for blind review (no author names in the document).

### Step 6: Review & Submit

1. Review all entered information
2. Accept the submission terms
3. Click "Submit Paper"
4. You'll receive a confirmation email with your Paper ID

---

## Managing Submissions

### Viewing Submissions

Go to `/submissions` to see all your papers:

| Status | Meaning |
|--------|---------|
| **Draft** | Not yet submitted, can be edited |
| **Submitted** | Under initial screening |
| **Under Review** | Being reviewed by assigned reviewers |
| **Revision Required** | Revisions requested by reviewers |
| **Accepted** | Paper accepted for publication |
| **Rejected** | Paper not accepted |
| **Camera-Ready** | Final version submitted |
| **Registered** | Fully registered for conference |

### Editing a Draft

1. Click on the draft submission
2. Make your changes
3. Click "Save Draft" or "Submit"

### Withdrawing a Submission

1. Go to submission details
2. Click "Withdraw Submission"
3. Confirm withdrawal
4. Note: Cannot be undone after review starts

---

## Responding to Reviews

### Viewing Reviews

Once reviews are complete:
1. Go to submission details
2. Click "View Reviews" tab
3. Read each reviewer's feedback

### Review Criteria

Reviewers evaluate:
- **Originality** (1-5): Novel contribution
- **Technical Quality** (1-5): Methodology soundness
- **Clarity** (1-5): Writing quality
- **Relevance** (1-5): Conference fit
- **Overall Recommendation**: Accept/Revise/Reject

### Submitting Revisions

If revision is required:

1. Click "Submit Revision"
2. Address each reviewer comment
3. Upload revised manuscript
4. Write a response letter explaining changes
5. Submit before the deadline

**Response Letter Template**:
\`\`\`
Dear Reviewers,

Thank you for your valuable feedback. We have addressed your comments as follows:

REVIEWER 1:
Comment 1: [Original comment]
Response: [Your response and changes made]

Comment 2: [Original comment]
Response: [Your response and changes made]

[Continue for all reviewers]

Best regards,
[Authors]
\`\`\`

---

## Camera-Ready Submission

After acceptance:

### Step 1: Prepare Final Version

1. Incorporate all reviewer suggestions
2. Add author names and affiliations
3. Follow conference formatting guidelines
4. Generate PDF meeting specifications

### Step 2: Copyright Transfer

1. Download copyright form
2. Fill and sign
3. Upload signed form

### Step 3: Upload Camera-Ready

1. Go to submission details
2. Click "Upload Camera-Ready"
3. Upload final PDF
4. Submit before deadline

### Formatting Checklist

- [ ] Paper follows template
- [ ] All figures are high resolution
- [ ] References are complete
- [ ] Page limit respected
- [ ] No identifying watermarks

---

## Registration & Payment

### Registration Types

| Type | Includes | Price (USD) |
|------|----------|-------------|
| **Early Bird** | Full access, proceedings, meals | $250 |
| **Regular** | Full access, proceedings, meals | $350 |
| **Student** | Full access, proceedings | $200 |
| **Virtual** | Online access only | $150 |

### Payment Process

1. Go to `/register/[submissionId]`
2. Select registration type
3. Enter billing information
4. Choose payment method:
   - **Stripe** (Credit/Debit Card) - International
   - **CCAvenue** - India (INR)
5. Complete payment
6. Download receipt

### Invoice Request

For institutional payments:
1. Contact conference organizers
2. Provide institution details
3. Receive pro-forma invoice
4. Complete bank transfer
5. Upload payment proof

---

## Conference Day

### Getting Your Pass

1. Go to `/conference-passes`
2. Download your QR code pass
3. Present at registration desk

### Virtual Attendance

For virtual registrants:
1. Go to `/virtual-session/[passId]`
2. Enter with your credentials
3. Join live sessions
4. Participate in Q&A

### Presenting Your Paper

1. Check your session schedule
2. Prepare presentation (15-20 minutes)
3. Arrive 10 minutes early
4. Connect your laptop
5. Present and answer questions

### Getting Certificates

After the conference:
1. Go to `/certificates`
2. Download your certificates:
   - Presentation Certificate
   - Participation Certificate
   - Best Paper (if applicable)

---

## FAQ

**Q: Can I submit to multiple conferences?**
A: Yes, but the same paper cannot be under review at multiple venues simultaneously.

**Q: What if I miss the deadline?**
A: Contact the conference organizers immediately. Late submissions may not be accepted.

**Q: How do I change co-authors after submission?**
A: Email the conference organizers with your request before the camera-ready deadline.

**Q: When will I receive the decision?**
A: Decisions are typically sent by the notification date listed on the conference page.

---

## Support

For help:
- Email: support@conference-system.com
- FAQ: `/help`
- Live Chat: Available during conference dates
