import { test, expect } from "@playwright/test"

test.describe("Authentication Flows @auth @critical", () => {
  test("should display login page correctly @smoke", async ({ page }) => {
    await page.goto("/login")

    // Check page elements
    await expect(page.getByRole("heading", { name: /sign in|login/i })).toBeVisible()
    await expect(page.getByLabel(/email/i)).toBeVisible()
    await expect(page.getByLabel(/password/i)).toBeVisible()
    await expect(page.getByRole("button", { name: /sign in|login/i })).toBeVisible()
  })

  test("should show validation errors for empty fields @critical", async ({ page }) => {
    await page.goto("/login")

    // Submit without filling fields
    await page.getByRole("button", { name: /sign in|login/i }).click()

    // Should show validation errors
    await expect(page.getByText(/email.*required|invalid.*email/i)).toBeVisible()
  })

  test("should show error for invalid credentials @critical", async ({ page }) => {
    await page.goto("/login")

    await page.getByLabel(/email/i).fill("invalid@example.com")
    await page.getByLabel(/password/i).fill("wrongpassword")
    await page.getByRole("button", { name: /sign in|login/i }).click()

    // Should show error message
    await expect(page.getByText(/invalid|incorrect|failed/i)).toBeVisible({ timeout: 10000 })
  })

  test("should redirect to dashboard after successful login @critical", async ({ page }) => {
    await page.goto("/login")

    // Use test credentials (from environment or test account)
    const testEmail = process.env.TEST_USER_EMAIL || "demo@example.com"
    const testPassword = process.env.TEST_USER_PASSWORD || "demo123"

    await page.getByLabel(/email/i).fill(testEmail)
    await page.getByLabel(/password/i).fill(testPassword)
    await page.getByRole("button", { name: /sign in|login/i }).click()

    // Should redirect to dashboard
    await expect(page).toHaveURL(/dashboard|admin/, { timeout: 15000 })
  })
})
