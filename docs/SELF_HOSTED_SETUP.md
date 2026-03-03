# Self-Hosted Deployment Guide

Complete guide for deploying IFERP SaaS on your own infrastructure.

## Deployment Options

1. **Docker Compose** (Recommended for most users)
2. **Kubernetes** (Enterprise deployments)
3. **Virtual Machine** (Ubuntu/Debian without Docker)

## Option 1: Docker Compose Deployment

### System Requirements

- Ubuntu 20.04+ or Debian 11+
- 4GB RAM minimum
- 20GB storage minimum
- Docker & Docker Compose installed

### Installation Steps

\`\`\`bash
# 1. Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
newgrp docker

# 2. Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 3. Clone repository
git clone https://github.com/yourusername/iferp-saas.git /opt/iferp-saas
cd /opt/iferp-saas

# 4. Run setup script
chmod +x scripts/setup-production.sh
./scripts/setup-production.sh yourdomain.com

# 5. Start services
docker-compose --profile production up -d

# 6. Initialize database
docker-compose exec app npx prisma migrate deploy
docker-compose exec app npm run seed
\`\`\`

### Access Points

- **Web UI**: https://yourdomain.com
- **API**: https://yourdomain.com/api
- **Admin Panel**: https://yourdomain.com/admin

---

## Option 2: Virtual Machine Deployment

For Ubuntu/Debian without Docker:

\`\`\`bash
# System updates
sudo apt-get update && sudo apt-get upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib

# Create database
sudo -u postgres createdb iferp_platform
sudo -u postgres createuser -P iferp_user

# Clone and setup
git clone https://github.com/yourusername/iferp-saas.git /opt/iferp-saas
cd /opt/iferp-saas
npm install

# Configure environment
cp .env.example .env
# Edit .env with database URL

# Build and start
npm run build
npm start
\`\`\`

---

## Nginx Reverse Proxy Configuration

Create `/etc/nginx/sites-available/iferp-saas`:

\`\`\`nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    client_max_body_size 100M;
}
\`\`\`

Enable it:
\`\`\`bash
sudo ln -s /etc/nginx/sites-available/iferp-saas /etc/nginx/sites-enabled/
sudo systemctl restart nginx
\`\`\`

---

## SSL Certificate Setup

Using Let's Encrypt:

\`\`\`bash
# Install certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Generate certificate
sudo certbot certonly --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
\`\`\`

---

## Backup & Recovery

### Automated Daily Backups

Add to crontab (`crontab -e`):

\`\`\`bash
# Database backup at 2 AM daily
0 2 * * * docker-compose -f /opt/iferp-saas/docker-compose.yml exec -T postgres pg_dump -U iferp_user iferp_platform | gzip > /opt/backups/db-$(date +\%Y\%m\%d).sql.gz

# Upload to S3 (optional)
0 3 * * * aws s3 sync /opt/backups/ s3://your-bucket/backups/

# Cleanup old backups
0 4 * * * find /opt/backups -name "db-*.sql.gz" -mtime +30 -delete
\`\`\`

### Manual Backup

\`\`\`bash
cd /opt/iferp-saas
docker-compose exec -T postgres pg_dump -U iferp_user iferp_platform | gzip > backup-$(date +%Y%m%d-%H%M%S).sql.gz
\`\`\`

### Restore from Backup

\`\`\`bash
cd /opt/iferp-saas
gunzip -c backup-YYYYMMDD-HHMMSS.sql.gz | docker-compose exec -T postgres psql -U iferp_user iferp_platform
\`\`\`

---

## Monitoring & Logs

### View Logs

\`\`\`bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app

# Last 100 lines
docker-compose logs --tail=100 app
\`\`\`

### Performance Monitoring

\`\`\`bash
# CPU & Memory usage
docker stats

# Database connections
docker-compose exec postgres psql -U iferp_user -d iferp_platform -c "SELECT datname, count(*) FROM pg_stat_activity GROUP BY datname;"

# Slow queries
docker-compose exec postgres psql -U iferp_user -d iferp_platform -c "SET log_min_duration_statement = 1000;"
\`\`\`

---

## Updating the Application

\`\`\`bash
cd /opt/iferp-saas

# Pull latest code
git pull origin main

# Update dependencies
npm install

# Run migrations
docker-compose exec app npx prisma migrate deploy

# Restart services
docker-compose restart app
\`\`\`

---

## Troubleshooting

### Port Already in Use

\`\`\`bash
# Find what's using port 3000
sudo lsof -i :3000

# Kill the process
sudo kill -9 <PID>
\`\`\`

### Database Connection Failed

\`\`\`bash
# Check PostgreSQL is running
docker-compose ps postgres

# Test connection
docker-compose exec postgres psql -U iferp_user -d iferp_platform -c "SELECT 1;"
\`\`\`

### High Memory Usage

\`\`\`bash
# Check container stats
docker stats

# Restart to free memory
docker-compose restart app

# Check for memory leaks in logs
docker-compose logs app | grep -i memory
\`\`\`

### SSL Certificate Issues

\`\`\`bash
# Verify certificate
sudo openssl x509 -in /etc/letsencrypt/live/yourdomain.com/fullchain.pem -text -noout

# Renew certificate manually
sudo certbot renew --dry-run
sudo certbot renew
\`\`\`

---

## Support

For deployment issues:
1. Check logs: `docker-compose logs -f`
2. Review configuration: `cat .env`
3. Test connectivity: `curl http://localhost:3000/api/health`
4. Contact support: support@iferp.org
