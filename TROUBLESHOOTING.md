# Troubleshooting Guide

## Common Issues and Solutions

### Database Connection Errors

**Error: "ECONNREFUSED localhost:5432"**
- PostgreSQL container not running
- Solution: `docker-compose up -d postgres`

**Error: "password authentication failed"**
- Incorrect DATABASE_URL credentials
- Solution: Verify .env.local DATABASE_URL matches docker-compose settings

**Error: "database does not exist"**
- Database not created during setup
- Solution: Run `docker-compose exec postgres createdb -U iferp_user iferp_platform`

### Migration Issues

**Error: "The migration X could not start"**
- Schema conflict or lock
- Solution: `docker-compose exec app npx prisma migrate resolve --rolled-back X`

**Error: "Prisma client out of sync"**
- Prisma client not regenerated after schema change
- Solution: `docker-compose exec app npm run db:generate`

### Application Startup

**Error: "@prisma/client not found"**
- Prisma client not installed or generated
- Solution: `npm install` then `npm run db:generate`

**Error: "Port 3000 already in use"**
- Another service running on port 3000
- Solution: `sudo lsof -i :3000` to find process, then kill or use different port

### Docker Issues

**Error: "docker: command not found"**
- Docker not installed
- Solution: Install Docker following official docs

**Error: "permission denied while trying to connect"**
- User not in docker group
- Solution: `sudo usermod -aG docker $USER && newgrp docker`

**Containers using too much disk space**
- Old images, volumes, or logs
- Solution: `docker system prune -a --volumes`

### Performance Issues

**Slow database queries**
- Missing indexes
- Solution: Run index creation script or increase PostgreSQL resources

**High memory usage**
- Too many connections or large datasets
- Solution: Check `docker stats`, increase container limits

**Application timeout on startup**
- Database migration taking too long
- Solution: Increase timeout in docker-compose health check

## Debugging Tips

### Check Logs

\`\`\`bash
# Real-time logs
docker-compose logs -f

# Last 100 lines
docker-compose logs --tail 100

# Specific service
docker-compose logs app
\`\`\`

### Database Debugging

\`\`\`bash
# Connect to database
docker-compose exec postgres psql -U iferp_user -d iferp_platform

# Check table structure
\\dt

# Check specific table
\\d "Submission"

# Run query
SELECT * FROM "User" LIMIT 5;
\`\`\`

### Verify Environment

\`\`\`bash
# Show current environment
docker-compose config

# Check if variables are set
echo $DATABASE_URL
echo $JWT_SECRET
\`\`\`

### Test API Endpoints

\`\`\`bash
# Health check
curl http://localhost:3000/api/health

# Debug with verbose output
curl -v http://localhost:3000/api/admin/dashboard
\`\`\`

## Performance Optimization

### Database Optimization

\`\`\`bash
# Analyze query performance
EXPLAIN ANALYZE SELECT * FROM "Submission" WHERE status = 'SUBMITTED';

# Vacuum and analyze
docker-compose exec postgres psql -U iferp_user -d iferp_platform -c "VACUUM ANALYZE;"

# Check index usage
SELECT * FROM pg_stat_user_indexes WHERE idx_scan = 0;
\`\`\`

### Application Optimization

- Enable Redis caching: Set `REDIS_URL` environment variable
- Increase Node.js memory: `NODE_OPTIONS=--max-old-space-size=2048`
- Use connection pooling
- Implement pagination for large datasets

## Rollback Procedures

### Rollback Last Migration

\`\`\`bash
# See available migrations
docker-compose exec app npx prisma migrate status

# Rollback last migration
docker-compose exec app npx prisma migrate resolve --rolled-back migration_name
\`\`\`

### Restore from Backup

\`\`\`bash
# Stop containers
docker-compose down

# Restore database
docker-compose up -d postgres
docker-compose exec -T postgres psql -U iferp_user iferp_platform < backup.sql

# Restart services
docker-compose up -d
\`\`\`

## Support Resources

1. Check application logs
2. Review database schema and relationships
3. Verify environment configuration
4. Test API endpoints
5. Check Docker container health
6. Review PostgreSQL logs
7. Contact support with detailed error messages
