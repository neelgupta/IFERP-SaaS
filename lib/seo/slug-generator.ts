import prisma from "@/lib/db"

/**
 * Generate URL-friendly slug from text
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove special characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/--+/g, "-") // Replace multiple hyphens with single
    .replace(/^-+|-+$/g, "") // Remove leading/trailing hyphens
    .slice(0, 100) // Reasonable max length
}

/**
 * Generate unique conference slug
 * Automatically appends counter if slug exists
 */
export async function generateUniqueConferenceSlug(
  name: string,
  organizationId: string,
  existingSlug?: string,
): Promise<string> {
  const slug = generateSlug(name)

  // If updating existing conference with same slug, keep it
  if (existingSlug && existingSlug === slug) {
    return slug
  }

  // Check for conflicts
  let counter = 1
  let uniqueSlug = slug

  while (
    await prisma.conference.findFirst({
      where: {
        slug: uniqueSlug,
        organizationId,
        isDeleted: false,
      },
    })
  ) {
    uniqueSlug = `${slug}-${counter}`
    counter++
  }

  return uniqueSlug
}

/**
 * Validate slug format
 */
export function isValidSlug(slug: string): boolean {
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
  return slugRegex.test(slug)
}
