# Self-Hosting Cron Jobs Setup Guide

This guide explains how to set up scheduled campaign sending when deploying outside of Vercel.

## Overview

The campaign scheduling system requires a cron job to periodically check for scheduled campaigns and send them. On Vercel, this is handled automatically via `vercel.json`. For self-hosted deployments, you need to configure this manually.

## Endpoint Details

| Property | Value |
|----------|-------|
| **URL** | `/api/cron/send-scheduled-campaigns` |
| **Method** | `GET` |
| **Auth Header** | `Authorization: Bearer YOUR_CRON_SECRET` |
| **Frequency** | Every 5 minutes |

## Environment Variables

Add these to your `.env` file:

\`\`\`env
# Required: Secret key for authenticating cron requests
CRON_SECRET=your-secure-random-string-here

# Generate a secure secret:
# openssl rand -hex 32
\`\`\`

---

## Option 1: System Crontab (Linux/Unix)

Best for: VPS, dedicated servers, Docker containers

### Setup Steps

1. **Open crontab editor:**
   \`\`\`bash
   crontab -e
   \`\`\`

2. **Add the cron job:**
   \`\`\`bash
   # Run every 5 minutes
   */5 * * * * curl -s -X GET "https://your-domain.com/api/cron/send-scheduled-campaigns" -H "Authorization: Bearer YOUR_CRON_SECRET" >> /var/log/campaign-cron.log 2>&1
   \`\`\`

3. **Verify the cron is set:**
   \`\`\`bash
   crontab -l
   \`\`\`

### With Logging and Error Handling

\`\`\`bash
*/5 * * * * /usr/bin/curl -s -f -X GET "https://your-domain.com/api/cron/send-scheduled-campaigns" \
  -H "Authorization: Bearer YOUR_CRON_SECRET" \
  -H "Content-Type: application/json" \
  --max-time 120 \
  >> /var/log/campaign-cron.log 2>&1 \
  || echo "$(date): Cron failed" >> /var/log/campaign-cron-errors.log
\`\`\`

### Log Rotation

Create `/etc/logrotate.d/campaign-cron`:

\`\`\`
/var/log/campaign-cron.log {
    daily
    rotate 7
    compress
    missingok
    notifempty
}
\`\`\`

---

## Option 2: Docker with Cron

Best for: Docker deployments, container orchestration

### Using a Sidecar Container

**docker-compose.yml:**

\`\`\`yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - CRON_SECRET=${CRON_SECRET}
    
  cron:
    image: alpine:latest
    depends_on:
      - app
    environment:
      - APP_URL=http://app:3000
      - CRON_SECRET=${CRON_SECRET}
    command: >
      sh -c "
        echo '*/5 * * * * wget -q -O - --header=\"Authorization: Bearer '$$CRON_SECRET'\" '$$APP_URL'/api/cron/send-scheduled-campaigns >> /var/log/cron.log 2>&1' > /etc/crontabs/root
        && crond -f -l 2
      "
\`\`\`

### Using Supercronic (Recommended for Docker)

**Dockerfile.cron:**

\`\`\`dockerfile
FROM alpine:latest

# Install supercronic
RUN apk add --no-cache curl
ADD https://github.com/aptible/supercronic/releases/download/v0.2.29/supercronic-linux-amd64 /usr/local/bin/supercronic
RUN chmod +x /usr/local/bin/supercronic

# Add crontab
COPY crontab /etc/crontab

CMD ["/usr/local/bin/supercronic", "/etc/crontab"]
\`\`\`

**crontab:**

\`\`\`
*/5 * * * * curl -s -X GET "${APP_URL}/api/cron/send-scheduled-campaigns" -H "Authorization: Bearer ${CRON_SECRET}"
\`\`\`

---

## Option 3: Systemd Timer (Linux)

Best for: Systemd-based Linux distributions

### Create Service File

**/etc/systemd/system/campaign-cron.service:**

\`\`\`ini
[Unit]
Description=Send Scheduled Campaigns
After=network.target

[Service]
Type=oneshot
ExecStart=/usr/bin/curl -s -X GET "https://your-domain.com/api/cron/send-scheduled-campaigns" -H "Authorization: Bearer YOUR_CRON_SECRET"
\`\`\`

### Create Timer File

**/etc/systemd/system/campaign-cron.timer:**

\`\`\`ini
[Unit]
Description=Run campaign cron every 5 minutes

[Timer]
OnBootSec=1min
OnUnitActiveSec=5min
AccuracySec=1s

[Install]
WantedBy=timers.target
\`\`\`

### Enable and Start

\`\`\`bash
sudo systemctl daemon-reload
sudo systemctl enable campaign-cron.timer
sudo systemctl start campaign-cron.timer

# Check status
sudo systemctl status campaign-cron.timer
sudo systemctl list-timers
\`\`\`

---

## Option 4: PM2 (Node.js Process Manager)

Best for: Node.js deployments with PM2

**ecosystem.config.js:**

\`\`\`javascript
module.exports = {
  apps: [
    {
      name: 'app',
      script: 'npm',
      args: 'start',
    },
    {
      name: 'campaign-cron',
      script: 'scripts/cron-runner.js',
      cron_restart: '*/5 * * * *',
      autorestart: false,
    }
  ]
}
\`\`\`

**scripts/cron-runner.js:**

\`\`\`javascript
const https = require('https');

const options = {
  hostname: process.env.APP_HOSTNAME || 'localhost',
  port: process.env.APP_PORT || 3000,
  path: '/api/cron/send-scheduled-campaigns',
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${process.env.CRON_SECRET}`
  }
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log(`[${new Date().toISOString()}] Cron response:`, data);
    process.exit(0);
  });
});

req.on('error', (error) => {
  console.error(`[${new Date().toISOString()}] Cron error:`, error.message);
  process.exit(1);
});

req.end();
\`\`\`

---

## Option 5: External Cron Services (Zero Infrastructure)

Best for: Serverless deployments, when you can't run cron locally

### cron-job.org (Free)

1. Create account at [cron-job.org](https://cron-job.org)
2. Add new cron job:
   - **URL:** `https://your-domain.com/api/cron/send-scheduled-campaigns`
   - **Schedule:** Every 5 minutes
   - **Request Method:** GET
   - **Headers:** `Authorization: Bearer YOUR_CRON_SECRET`

### EasyCron

1. Create account at [easycron.com](https://easycron.com)
2. Add cron job with same configuration

### Upstash QStash

1. Create account at [upstash.com](https://upstash.com)
2. Create a schedule:
   \`\`\`bash
   curl -X POST "https://qstash.upstash.io/v2/schedules" \
     -H "Authorization: Bearer QSTASH_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "destination": "https://your-domain.com/api/cron/send-scheduled-campaigns",
       "cron": "*/5 * * * *",
       "headers": {
         "Authorization": "Bearer YOUR_CRON_SECRET"
       }
     }'
   \`\`\`

---

## AWS Deployment Options

### AWS EventBridge + Lambda

**Lambda Function:**

\`\`\`javascript
const https = require('https');

exports.handler = async (event) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: process.env.APP_DOMAIN,
      path: '/api/cron/send-scheduled-campaigns',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${process.env.CRON_SECRET}`
      }
    };
    
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
    });
    
    req.on('error', reject);
    req.end();
  });
};
\`\`\`

**EventBridge Rule:** `rate(5 minutes)`

---

## Monitoring & Troubleshooting

### Health Check Endpoint

Test your cron setup:

\`\`\`bash
curl -X GET "https://your-domain.com/api/cron/send-scheduled-campaigns" \
  -H "Authorization: Bearer YOUR_CRON_SECRET" \
  -v
\`\`\`

### Expected Response

\`\`\`json
{
  "success": true,
  "message": "No scheduled campaigns to send",
  "processed": 0,
  "checkedAt": "2026-01-05T10:00:00.000Z"
}
\`\`\`

### Common Issues

| Issue | Solution |
|-------|----------|
| 401 Unauthorized | Check CRON_SECRET matches in env and cron command |
| Connection refused | Ensure app is running and accessible |
| Timeout | Increase curl timeout: `--max-time 120` |
| SSL errors | Add `--insecure` for self-signed certs (not recommended for production) |

### Logs to Check

\`\`\`bash
# Application logs
tail -f /var/log/app.log | grep "\[Cron\]"

# Cron execution logs
tail -f /var/log/campaign-cron.log

# System cron logs
tail -f /var/log/syslog | grep CRON
\`\`\`

---

## Timezone Handling

Campaigns store both the scheduled time (in UTC) and the original timezone selected by the user. The cron job:

1. Checks campaigns where `scheduled_at <= NOW()`
2. The `scheduled_at` is already converted to UTC when saved
3. Logs include original timezone for debugging

No additional timezone configuration is needed on the cron side.

---

## Security Best Practices

1. **Use a strong CRON_SECRET:** Generate with `openssl rand -hex 32`
2. **Use HTTPS:** Always use HTTPS in production
3. **IP Whitelisting:** If possible, restrict the cron endpoint to known IPs
4. **Rate Limiting:** The endpoint processes max 10 campaigns per run
5. **Monitoring:** Set up alerts for cron failures

---

## Quick Start Checklist

- [ ] Set `CRON_SECRET` environment variable
- [ ] Choose a cron method from options above
- [ ] Configure cron to run every 5 minutes
- [ ] Test with a manual curl request
- [ ] Verify logs show successful execution
- [ ] Create a test scheduled campaign
- [ ] Confirm campaign sends at scheduled time
