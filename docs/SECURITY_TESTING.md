# Security Testing Guide

## Overview

This guide covers security testing procedures for the multi-tenant conference management system.

## Running Security Tests

### Automated Test Suite

Run the automated security test script:

\`\`\`bash
npx tsx scripts/test-security.ts
\`\`\`

This tests:
- Cross-tenant data isolation
- Orphaned records detection
- Subscription limit configuration
- Data integrity checks

### Manual Testing Checklist

#### 1. Cross-Tenant Access Prevention

**Test**: User in Org A cannot access Org B's data

Steps:
1. Create two test organizations
2. Login as user in Org A
3. Attempt to access resources from Org B using API calls
4. Verify all requests return 404 or 403

**Expected**: No data from other organizations is visible

#### 2. Subdomain Isolation

**Test**: Each subdomain shows only its organization's data

Steps:
1. Access `org1.platform.com`
2. Login and note visible conferences
3. Access `org2.platform.com`
4. Login and verify different conferences shown

**Expected**: Complete UI isolation between subdomains

#### 3. Subscription Limit Enforcement

**Test**: Limits prevent resource creation when exceeded

Steps:
1. Set organization conference limit to 5
2. Create 5 conferences
3. Attempt to create 6th conference
4. Verify error message with upgrade prompt

**Expected**: Creation blocked with clear error message

#### 4. Session Hijacking Prevention

**Test**: Sessions contain organization context

Steps:
1. Login to Org A and inspect session token
2. Copy session token
3. Try using token on Org B's subdomain
4. Verify access denied or wrong org data not shown

**Expected**: Session bound to specific organization

#### 5. Email Uniqueness Per Org

**Test**: Same email can exist in multiple orgs

Steps:
1. Create user `test@example.com` in Org A
2. Create user `test@example.com` in Org B
3. Verify both users created successfully
4. Verify login works correctly for each org's subdomain

**Expected**: Email unique per organization, not globally

## SQL Injection Testing

Test all API endpoints with SQL injection attempts:

\`\`\`bash
# Test submission creation
curl -X POST /api/submissions \
  -H "Content-Type: application/json" \
  -d '{"title": "Test'; DROP TABLE submissions;--"}'
\`\`\`

**Expected**: No SQL errors, input properly sanitized

## Authorization Testing

### Role-Based Access Control

Test that:
- Authors cannot access admin endpoints
- Reviewers cannot modify submissions they don't review
- Editors cannot access super-admin panel
- Super-admin can only access own organization data

## Data Migration Security

When migrating existing data:

1. **Backup First**: Always backup database before migration
2. **Test on Staging**: Run migration on staging environment
3. **Verify Counts**: Count records before and after
4. **Check Orphans**: Ensure no records left without organizationId
5. **Validate References**: Verify all foreign keys point to same org

## Monitoring and Alerts

Set up alerts for:
- Failed login attempts from unusual locations
- Attempts to access resources with wrong organizationId
- Subscription limit violations
- Unusual API usage patterns

## Incident Response

If security issue detected:

1. Identify affected organizations
2. Suspend affected accounts if necessary
3. Review audit logs for full scope
4. Patch vulnerability immediately
5. Notify affected customers
6. Document incident and resolution

## Compliance

### GDPR Considerations

- User data scoped to organization
- Data export available per organization
- Deletion cascades properly within organization
- Cross-org data not exposed in exports

### Data Retention

- Soft deletes maintain referential integrity
- Hard deletes remove all traces
- Audit logs retained per compliance requirements

## Regular Security Audits

Schedule:
- Weekly: Automated test suite
- Monthly: Manual penetration testing
- Quarterly: Third-party security audit
- Annually: Comprehensive security review

## Reporting Security Issues

If you discover a security vulnerability:

1. Do NOT open a public issue
2. Email security@yourplatform.com
3. Include detailed reproduction steps
4. Allow 48 hours for initial response

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Multi-Tenancy Security Patterns](https://docs.microsoft.com/en-us/azure/architecture/patterns/multi-tenancy)
- [API Security Checklist](https://github.com/shieldfy/API-Security-Checklist)
