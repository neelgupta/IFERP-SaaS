// Logger configuration for Better Stack Logtail
// Uses simple console logging in v0/development, Logtail in production deployments

const isDevelopment = process.env.NODE_ENV === "development"
const logtailSourceToken = process.env.LOGTAIL_SOURCE_TOKEN

// Simple logger implementation that works everywhere
const createLogger = () => {
  const formatLog = (level: string, data: Record<string, unknown>) => {
    const timestamp = new Date().toISOString()
    return { timestamp, level, app: "iferp-platform", env: process.env.NODE_ENV, ...data }
  }

  return {
    info: (data: Record<string, unknown> | string) => {
      const logData = typeof data === "string" ? { message: data } : data
      console.log(JSON.stringify(formatLog("info", logData)))
    },
    warn: (data: Record<string, unknown> | string) => {
      const logData = typeof data === "string" ? { message: data } : data
      console.warn(JSON.stringify(formatLog("warn", logData)))
    },
    error: (data: Record<string, unknown> | string) => {
      const logData = typeof data === "string" ? { message: data } : data
      console.error(JSON.stringify(formatLog("error", logData)))
    },
    debug: (data: Record<string, unknown> | string) => {
      if (isDevelopment) {
        const logData = typeof data === "string" ? { message: data } : data
        console.debug(JSON.stringify(formatLog("debug", logData)))
      }
    },
  }
}

// Create the logger instance
export const logger = createLogger()

// Structured logging helpers
export const log = {
  // API request logging
  api: (method: string, path: string, statusCode: number, duration: number, metadata?: Record<string, unknown>) => {
    logger.info({
      type: "api_request",
      method,
      path,
      statusCode,
      duration,
      ...metadata,
    })
  },

  // Error logging
  error: (error: Error | string, context?: Record<string, unknown>) => {
    const errorObj = error instanceof Error ? error : new Error(error)
    logger.error({
      type: "error",
      message: errorObj.message,
      stack: errorObj.stack,
      ...context,
    })
  },

  // User action logging
  userAction: (action: string, userId: string, metadata?: Record<string, unknown>) => {
    logger.info({
      type: "user_action",
      action,
      userId,
      ...metadata,
    })
  },

  // Authentication events
  auth: (
    event: "login" | "logout" | "signup" | "password_reset" | "otp_verify",
    userId?: string,
    metadata?: Record<string, unknown>,
  ) => {
    logger.info({
      type: "auth_event",
      event,
      userId,
      ...metadata,
    })
  },

  // Newsletter/Email events
  email: (
    event: "sent" | "delivered" | "opened" | "clicked" | "bounced" | "failed",
    metadata?: Record<string, unknown>,
  ) => {
    logger.info({
      type: "email_event",
      event,
      ...metadata,
    })
  },

  // Submission events
  submission: (
    event: "created" | "updated" | "reviewed" | "accepted" | "rejected",
    submissionId: string,
    metadata?: Record<string, unknown>,
  ) => {
    logger.info({
      type: "submission_event",
      event,
      submissionId,
      ...metadata,
    })
  },

  // Payment events
  payment: (event: "initiated" | "completed" | "failed" | "refunded", metadata?: Record<string, unknown>) => {
    logger.info({
      type: "payment_event",
      event,
      ...metadata,
    })
  },

  // System events
  system: (event: string, metadata?: Record<string, unknown>) => {
    logger.info({
      type: "system_event",
      event,
      ...metadata,
    })
  },

  // Performance logging
  performance: (operation: string, duration: number, metadata?: Record<string, unknown>) => {
    logger.info({
      type: "performance",
      operation,
      duration,
      ...metadata,
    })
  },

  // Security events
  security: (event: string, severity: "low" | "medium" | "high" | "critical", metadata?: Record<string, unknown>) => {
    const logFn = severity === "critical" || severity === "high" ? logger.warn : logger.info
    logFn({
      type: "security_event",
      event,
      severity,
      ...metadata,
    })
  },

  // Debug logging (only in development)
  debug: (message: string, metadata?: Record<string, unknown>) => {
    logger.debug({
      type: "debug",
      message,
      ...metadata,
    })
  },
}

// Export the logger for direct use
export default logger
