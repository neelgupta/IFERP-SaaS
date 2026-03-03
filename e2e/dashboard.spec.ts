import { test, expect } from "@playwright/test"

test.describe("Admin Dashboard @critical", () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto("/login")
    const testEmail = process.env.TEST_USER_EMAIL || "demo@example.com"
    const testPassword = process.env.TEST_USER_PASSWORD || "demo123"

    await page.getByLabel(/email/i).fill(testEmail)
    await page.getByLabel(/password/i).fill(testPassword)
    await page.getByRole("button", { name: /sign in|login/i }).click()

    // Wait for dashboard to load
    await page.waitForURL(/dashboard|admin/, { timeout: 15000 })
  })

  test("should display dashboard with key metrics @critical", async ({ page }) => {
    // Check dashboard elements
    await expect(page.getByRole("heading")).toBeVisible()

    // Check for stats/metrics cards
    const cards = page.locator("[class*='card']")
    await expect(cards.first()).toBeVisible({ timeout: 10000 })
  })

  test("should navigate to submissions page @critical", async ({ page }) => {
    // Click on submissions link
    await page
      .getByRole("link", { name: /submission/i })
      .first()
      .click()

    // Should load submissions page
    await expect(page).toHaveURL(/submission/i)
    await expect(page.getByRole("heading", { name: /submission/i })).toBeVisible()
  })

  test("should navigate to user management @critical", async ({ page }) => {
    // Click on users link
    await page.getByRole("link", { name: /user/i }).first().click()

    // Should load users page
    await expect(page).toHaveURL(/user/i)
  })

  test("should open sidebar navigation on mobile @smoke", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.reload()

    // Sidebar toggle should be visible
    const sidebarToggle = page.getByRole("button", { name: /menu|sidebar|toggle/i })
    if (await sidebarToggle.isVisible()) {
      await sidebarToggle.click()
      // Sidebar should be visible
      await expect(page.getByRole("navigation")).toBeVisible()
    }
  })
})
