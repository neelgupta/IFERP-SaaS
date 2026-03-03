export type ModuleSubscriptionStatus = "ACTIVE" | "SUSPENDED" | "CANCELLED" | "PENDING_DELETION"

export interface ModuleSubscription {
  moduleId: string
  moduleName: string
  status: ModuleSubscriptionStatus
  subscribedAt: Date
  suspendedAt?: Date
  cancelledAt?: Date
  deletionScheduledAt?: Date
  price: number
}

export interface ModuleLifecycleAction {
  action: "subscribe" | "suspend" | "resume" | "cancel" | "delete"
  moduleId: string
  reason?: string
  scheduledFor?: Date
}

export interface SuspendedModule {
  moduleId: string
  suspendedAt: string
  deleteAt: string
  reason?: string
}
