# Reviewer User Guide

This guide explains how to use the Conference Management System as a Reviewer.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Dashboard Overview](#dashboard-overview)
3. [Managing Invitations](#managing-invitations)
4. [Reviewing Papers](#reviewing-papers)
5. [Submitting Reviews](#submitting-reviews)
6. [Best Practices](#best-practices)

---

## Getting Started

### Becoming a Reviewer

Reviewers are invited by conference organizers. You'll receive:
1. Email invitation with review request
2. Link to accept/decline
3. Access to reviewer portal upon acceptance

### Accepting an Invitation

1. Click the link in your invitation email
2. Or go to `/reviewer/invite/[token]`
3. Review the paper abstract and requirements
4. Click "Accept" or "Decline"

### Logging In

1. Go to `/login`
2. Enter your email: `reviewer@example.com`
3. Enter OTP code (demo: `123456`)
4. You'll be redirected to `/reviewer`

---

## Dashboard Overview

Your reviewer dashboard (`/reviewer`) shows:

| Section | Description |
|---------|-------------|
| **Active Assignments** | Papers awaiting your review |
| **Pending Invitations** | New review requests |
| **Completed Reviews** | Your submitted reviews |
| **Statistics** | Total reviews, average rating |

### Key Metrics

- **Current Workload**: Active assignments
- **Max Assignments**: Your configured limit
- **Average Rating**: Your review quality score
- **Total Reviews**: Lifetime completed reviews

---

## Managing Invitations

### Viewing Invitations

Go to `/reviewer/invitations` to see:
- Paper title and abstract
- Conference name
- Review deadline
- Accept/Decline buttons

### Accepting an Invitation

Before accepting, consider:
- [ ] Is the topic within your expertise?
- [ ] Can you meet the deadline?
- [ ] Do you have any conflicts of interest?

Click "Accept" to add the paper to your assignments.

### Declining an Invitation

If you cannot review:
1. Click "Decline"
2. Optionally provide a reason
3. Suggest alternative reviewers if possible

### Conflict of Interest

Decline if you have:
- Co-authored with any author
- Institutional relationship
- Financial interest
- Personal relationship
- Prior access to the work

---

## Reviewing Papers

### Accessing Assigned Papers

1. Go to `/reviewer/assignments`
2. Click on a paper to start reviewing
3. Download the manuscript PDF

### Review Timeline

| Phase | Time Allocation |
|-------|-----------------|
| Initial Read | 1-2 hours |
| Detailed Analysis | 2-3 hours |
| Writing Review | 1-2 hours |
| Final Check | 30 minutes |

### Evaluation Criteria

Rate each criterion from 1-5:

| Score | Meaning |
|-------|---------|
| 5 | Excellent - Top 10% |
| 4 | Good - Above average |
| 3 | Average - Acceptable |
| 2 | Below Average - Needs work |
| 1 | Poor - Significant issues |

#### Criteria Definitions

**Originality (1-5)**
- Novel contribution to the field
- Unique approach or methodology
- Not previously published elsewhere

**Technical Quality (1-5)**
- Sound methodology
- Correct analysis
- Reproducible results
- Appropriate experiments

**Clarity (1-5)**
- Well-organized structure
- Clear writing
- Understandable figures
- Complete explanations

**Depth of Research (1-5)**
- Comprehensive literature review
- Thorough experimentation
- Detailed analysis
- Strong conclusions

**Relevance (1-5)**
- Fits conference scope
- Addresses important problems
- Timely contribution
- Broad interest

---

## Submitting Reviews

### Review Form

Go to `/reviewer/assignments/[id]` to complete:

#### 1. Scores Section
Enter scores (1-5) for each criterion:
- Originality
- Technical Quality
- Clarity
- Depth of Research
- Relevance

#### 2. Written Feedback

**Strengths** (Required)
\`\`\`
List the paper's main strengths:
- Clear contribution to [field]
- Well-designed experiments
- Comprehensive evaluation
\`\`\`

**Weaknesses** (Required)
\`\`\`
List areas needing improvement:
- Limited comparison with [method]
- Missing details on [aspect]
- Unclear explanation of [section]
\`\`\`

**Suggestions** (Optional)
\`\`\`
Constructive suggestions:
- Consider adding [experiment]
- Clarify the [methodology]
- Include [additional analysis]
\`\`\`

**Confidential Comments** (For Editors Only)
\`\`\`
Notes not shared with authors:
- Concerns about [issue]
- Recommendation rationale
\`\`\`

#### 3. Recommendation

Select one:
- **Accept**: Ready for publication
- **Minor Revision**: Small changes needed
- **Major Revision**: Significant changes required
- **Reject**: Does not meet standards

#### 4. Confidence Level

Rate your expertise (1-5):
- 5: Expert in this specific area
- 4: Knowledgeable in the field
- 3: Familiar with the topic
- 2: Limited expertise
- 1: Outside my expertise

### Submitting

1. Review all entered information
2. Click "Submit Review"
3. Confirm submission
4. Review is locked after submission

### Editing After Submission

Contact the program chair if you need to modify a submitted review.

---

## Best Practices

### Do's

- **Be Constructive**: Provide actionable feedback
- **Be Specific**: Reference sections/pages
- **Be Fair**: Evaluate objectively
- **Be Timely**: Submit before deadline
- **Be Professional**: Maintain respectful tone

### Don'ts

- **Don't Be Harsh**: Avoid personal criticism
- **Don't Assume**: Base feedback on paper content
- **Don't Delay**: Request extension if needed
- **Don't Share**: Keep paper confidential
- **Don't Copy**: Write original feedback

### Sample Review Comments

**Good Comment**:
> "The experimental setup in Section 4.2 lacks important details. Specifically, please clarify the hardware specifications used for training and the exact hyperparameters for the neural network architecture."

**Poor Comment**:
> "The experiments are incomplete."

### Handling Difficult Papers

**Poor Quality Paper**:
- Focus on constructive feedback
- Explain what's missing
- Suggest specific improvements

**Outside Your Expertise**:
- Rate confidence level honestly
- Focus on aspects you can evaluate
- Consider declining if too far outside expertise

**Potential Plagiarism**:
- Note in confidential comments
- Provide specific concerns
- Let editors investigate

---

## FAQ

**Q: How long should my review be?**
A: Typically 300-500 words of substantive feedback.

**Q: What if I can't meet the deadline?**
A: Contact the program chair immediately to request an extension or be reassigned.

**Q: Can I see other reviewers' comments?**
A: Usually after all reviews are submitted and decisions are made.

**Q: How is reviewer quality measured?**
A: Based on timeliness, thoroughness, and feedback from authors/editors.

---

## Support

For reviewer support:
- Email: reviewers@conference-system.com
- Contact Program Chair directly
- Review guidelines: `/reviewer/guidelines`
