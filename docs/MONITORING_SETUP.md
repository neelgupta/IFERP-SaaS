# Better Stack + Sentry Monitoring Setup Guide

## Overview

This guide covers setting up Better Stack (uptime monitoring) and Sentry (error tracking) integrations with your SaaS admin dashboard.

## Prerequisites

- Better Stack account (free tier available)
- Sentry account (free tier available)
- Admin access to your SaaS dashboard

## Phase 1: Initial Setup

### 1. Better Stack Configuration

1. Sign up at https://betterstack.com (free plan available)
2. Create monitors for critical API endpoints:
   - Newsletter API: `/api/admin/newsletter/send`
   - Contact Sync: `/api/admin/messaging/contacts`
   - Auth Service: `/api/auth/login`
   - Permissions: `/api/admin/permissions`

3. Get your API key:
   - Go to Settings → API Tokens
   - Copy your API key
   - Add to environment variables: `BETTER_STACK_API_KEY=xxx`

4. Set up Slack integration (optional):
   - Go to Integrations → Slack
   - Connect your Slack workspace
   - Select channel for alerts

### 2. Sentry Configuration

1. Sign up at https://sentry.io (free tier available)
2. Create a new project (select "Next.js")
3. Get your DSN:
   - Copy the DSN value
   - Add to environment variables: `NEXT_PUBLIC_SENTRY_DSN=xxx`

4. Instrument your app:
   - Sentry errors are automatically captured in API routes
   - No additional code needed for basic error tracking

### 3. Monitoring Settings Page

1. Navigate to `/admin/settings/monitoring`
2. Enter your Better Stack API key
3. Enter your Sentry DSN
4. Click "Connect" to verify credentials
5. Configure alert channels (email, Slack, webhooks)

## Phase 2: Real-time Webhooks

### Better Stack Webhooks

1. In Better Stack dashboard, go to Settings → Integrations
2. Create a webhook pointing to: `https://yourdomain.com/api/admin/monitoring/webhooks/better-stack`
3. Select events to track:
   - Monitor went down
   - Monitor came back up
   - Alert threshold exceeded

### Sentry Webhooks

1. In Sentry dashboard, go to Settings → Integrations
2. Create an alert rule:
   - Condition: "An event is seen"
   - Actions: Send to webhook
   - Webhook URL: `https://yourdomain.com/api/admin/monitoring/webhooks/sentry`

## Environment Variables

Add these to your Vercel environment variables:

\`\`\`
# Better Stack
BETTER_STACK_API_KEY=your_api_key_here

# Sentry
NEXT_PUBLIC_SENTRY_DSN=your_dsn_here

# Optional: Alert Channels
MONITORING_SLACK_WEBHOOK=https://hooks.slack.com/services/...
MONITORING_EMAIL_RECIPIENTS=admin@example.com,dev@example.com
\`\`\`

## Using the Monitoring Dashboard

### Access Points

- **Dashboard Widget**: Shows uptime %, error count, avg response time
- **Monitoring Page**: `/admin/monitoring` - Full incidents and performance view
- **Settings**: `/admin/settings/monitoring` - Configure integrations

### Dashboard Features

1. **Health Widget** (Admin Dashboard)
   - Real-time uptime percentage
   - Last 24h error count
   - Average response time
   - Last sync timestamp

2. **Monitoring Page** (Phase 1)
   - Recent incidents with timeline
   - Performance trends (7 days)
   - Top errors (24h)
   - Incident details and resolution status

3. **Incidents Page** (Phase 2)
   - Full incident history
   - Timeline with events
   - Error details and stack traces
   - User impact metrics

## API Endpoints

### Dashboard Data
- `GET /api/admin/monitoring/health-summary` - Current system health
- `GET /api/admin/monitoring/incidents` - Recent incidents

### Configuration
- `GET /api/admin/monitoring/integration` - Get current config
- `POST /api/admin/monitoring/integration` - Update config

### Webhooks (Phase 2)
- `POST /api/admin/monitoring/webhooks/better-stack` - Better Stack events
- `POST /api/admin/monitoring/webhooks/sentry` - Sentry events

## Troubleshooting

### Better Stack not syncing

1. Verify API key is correct and not expired
2. Check network connectivity
3. Review Better Stack dashboard for monitor health
4. Check application logs for errors

### Sentry errors not appearing

1. Verify DSN is correct
2. Ensure `NEXT_PUBLIC_SENTRY_DSN` is set
3. Check Sentry dashboard for project health
4. Verify webhook URL is accessible

### Alerts not triggering

1. Confirm Slack/email recipients are configured
2. Check alert conditions in Better Stack/Sentry
3. Verify webhook endpoints are receiving requests
4. Test with manual incident in Better Stack

## Free Tier Limits

### Better Stack Free
- 10 monitors maximum
- 3-minute check intervals
- 1 integration (Slack/email)
- 30-day data retention

### Sentry Free Developer
- 5,000 errors/month
- 5 million spans for tracing
- 50 session replays
- 7-day data retention

## Upgrading Plans

When ready to upgrade:
- Better Stack Pro: $29/month for unlimited monitors
- Sentry Paid: $99+/month for advanced features

Upgrade directly in their dashboards without affecting your integration.
