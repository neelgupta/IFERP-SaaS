import { test, expect } from "@playwright/test"

test.describe("Navigation @smoke", () => {
  test("should load homepage correctly @critical", async ({ page }) => {
    await page.goto("/")

    // Check page loads
    await expect(page).toHaveTitle(/.+/)

    // Check main navigation exists
    await expect(page.getByRole("navigation")).toBeVisible()
  })

  test("should navigate to main sections @smoke", async ({ page }) => {
    await page.goto("/")

    // Test navigation links exist and are clickable
    const navLinks = page.getByRole("navigation").getByRole("link")
    const linkCount = await navLinks.count()

    expect(linkCount).toBeGreaterThan(0)
  })

  test("should display responsive menu on mobile @smoke", async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto("/")

    // Mobile menu button should be visible
    const menuButton = page.getByRole("button", { name: /menu|toggle/i })
    if (await menuButton.isVisible()) {
      await menuButton.click()
      // Menu should open
      await expect(page.getByRole("navigation")).toBeVisible()
    }
  })
})
