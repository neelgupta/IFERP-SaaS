# Running the Monitoring Migration

## Prerequisites

- PostgreSQL database connection (same as your main app)
- Appropriate permissions to create tables

## Running the Migration

### Using SQL Client

1. Connect to your PostgreSQL database
2. Run the SQL script:
   \`\`\`bash
   psql -U your_user -d your_database -f scripts/migrations/005-monitoring-integration.sql
   \`\`\`

### Using Prisma

1. Verify `prisma/schema.prisma` includes the monitoring models
2. Create and apply migration:
   \`\`\`bash
   npx prisma migrate dev --name add_monitoring
   \`\`\`

### Verifying Migration

Check that these tables were created:
- `monitoring_integrations`
- `uptime_incidents`
- `error_logs`
- `performance_metrics`
- `alert_configurations`
- `incident_timeline`

## Rollback (if needed)

\`\`\`sql
DROP TABLE IF EXISTS incident_timeline CASCADE;
DROP TABLE IF EXISTS alert_configurations CASCADE;
DROP TABLE IF EXISTS performance_metrics CASCADE;
DROP TABLE IF EXISTS error_logs CASCADE;
DROP TABLE IF EXISTS uptime_incidents CASCADE;
DROP TABLE IF EXISTS monitoring_integrations CASCADE;
