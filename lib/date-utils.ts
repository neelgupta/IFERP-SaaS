/**
 * Standardized date formatting utility for the application
 * Uses native JavaScript Date methods instead of date-fns
 */

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const monthsFull = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

function padZero(num: number): string {
  return num.toString().padStart(2, "0")
}

function formatAMPM(date: Date): string {
  let hours = date.getHours()
  const minutes = date.getMinutes()
  const ampm = hours >= 12 ? "PM" : "AM"
  hours = hours % 12
  hours = hours ? hours : 12
  return `${hours}:${padZero(minutes)} ${ampm}`
}

// Standard date format: "25 Jan 2024"
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "Pending"
  const d = typeof date === "string" ? new Date(date) : date
  if (isNaN(d.getTime())) return "Invalid date"
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
}

// Date with time: "25 Jan 2024, 2:30 PM"
export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "Pending"
  const d = typeof date === "string" ? new Date(date) : date
  if (isNaN(d.getTime())) return "Invalid date"
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${formatAMPM(d)}`
}

// Time only: "2:30 PM"
export function formatTime(date: Date | string | null | undefined): string {
  if (!date) return ""
  const d = typeof date === "string" ? new Date(date) : date
  if (isNaN(d.getTime())) return "Invalid time"
  return formatAMPM(d)
}

// Full month format: "25 January 2024"
export function formatDateFull(date: Date | string | null | undefined): string {
  if (!date) return "Pending"
  const d = typeof date === "string" ? new Date(date) : date
  if (isNaN(d.getTime())) return "Invalid date"
  return `${d.getDate()} ${monthsFull[d.getMonth()]} ${d.getFullYear()}`
}

// Relative date for deadlines (includes urgency context)
export function formatDeadline(date: Date | string | null | undefined): string {
  if (!date) return "No deadline"
  const d = typeof date === "string" ? new Date(date) : date
  if (isNaN(d.getTime())) return "Invalid date"
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
}

// ISO format for calendar exports: "20240125"
export function formatDateISO(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date
  return `${d.getFullYear()}${padZero(d.getMonth() + 1)}${padZero(d.getDate())}`
}

// ISO format with time for calendar exports: "20240125T143000"
export function formatDateTimeISO(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date
  return `${d.getFullYear()}${padZero(d.getMonth() + 1)}${padZero(d.getDate())}T${padZero(d.getHours())}${padZero(d.getMinutes())}${padZero(d.getSeconds())}`
}

// Relative time formatting for notifications
export function formatRelativeTime(date: Date | string | null | undefined): string {
  if (!date) return ""
  const d = typeof date === "string" ? new Date(date) : date
  if (isNaN(d.getTime())) return "Invalid date"

  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return "Just now"
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return `${diffDays}d ago`

  return `${d.getDate()} ${months[d.getMonth()]}`
}

// Calculate difference in days between two dates
export function differenceInDays(dateLeft: Date | string, dateRight: Date | string): number {
  const left = typeof dateLeft === "string" ? new Date(dateLeft) : dateLeft
  const right = typeof dateRight === "string" ? new Date(dateRight) : dateRight
  const diffMs = left.getTime() - right.getTime()
  return Math.floor(diffMs / (1000 * 60 * 60 * 24))
}

// Calculate difference in hours between two dates
export function differenceInHours(dateLeft: Date | string, dateRight: Date | string): number {
  const left = typeof dateLeft === "string" ? new Date(dateLeft) : dateLeft
  const right = typeof dateRight === "string" ? new Date(dateRight) : dateRight
  const diffMs = left.getTime() - right.getTime()
  return Math.floor(diffMs / (1000 * 60 * 60))
}
