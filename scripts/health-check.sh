#!/bin/bash
# Health check script for monitoring

echo "Checking IFERP SaaS Platform Health..."
echo "======================================="

# Check Docker containers
echo "1. Docker Containers:"
docker-compose ps

# Check application
echo ""
echo "2. Application Health:"
curl -s http://localhost:3000/api/health || echo "❌ Application not responding"

# Check database
echo ""
echo "3. Database Connection:"
docker-compose exec -T postgres pg_isready -U iferp_user || echo "❌ Database not responding"

# Check disk space
echo ""
echo "4. Disk Space:"
df -h | grep -E "/$|backup"

# Check logs for errors
echo ""
echo "5. Recent Errors:"
docker-compose logs --tail=20 | grep -i error || echo "✓ No recent errors"

echo ""
echo "✓ Health check complete"
