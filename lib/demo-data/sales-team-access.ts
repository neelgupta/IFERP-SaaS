// Demo sales team member with newsletter access enabled
export const DEMO_SALES_TEAM_MEMBER = {
  id: "sales-demo-1",
  email: "sales@demo.iferp.com",
  name: "Demo Sales",
  role: "SALES_TEAM",
  organizationId: "default-org-id",
  messagingAccess: true,
  newsletterAccess: true, // Newsletter access enabled
  createdAt: new Date("2024-01-01"),
}

export const SALES_TEAM_PERMISSIONS = {
  // Newsletter Permissions (Enabled)
  newsletter_access: true,
  newsletter_view_campaigns: true,
  newsletter_create_campaigns: true,
  newsletter_send_campaigns: true,
  newsletter_view_reports: true,
  newsletter_manage_templates: true,

  // Newsletter Restrictions (Disabled)
  newsletter_manage_settings: false,
  newsletter_delete_campaigns: false,
  newsletter_modify_api_keys: false,

  // Contact Permissions (Disabled - Data Protection)
  contacts_reveal_data: false,
  contacts_delete: false,
  contacts_export: false,

  // Audit Permissions (Disabled)
  messaging_view_analytics: false,
  messaging_view_audit_logs: false,
}

export const ADMIN_PERMISSIONS = {
  // All permissions enabled for admin
  newsletter_access: true,
  newsletter_view_campaigns: true,
  newsletter_create_campaigns: true,
  newsletter_send_campaigns: true,
  newsletter_view_reports: true,
  newsletter_manage_templates: true,
  newsletter_manage_settings: true,
  newsletter_delete_campaigns: true,
  newsletter_modify_api_keys: true,
  contacts_reveal_data: true,
  contacts_delete: true,
  contacts_export: true,
  messaging_view_analytics: true,
  messaging_view_audit_logs: true,
}
