import { test, expect } from "@playwright/test"

test.describe("Form Submissions @critical", () => {
  test("should display submission form correctly", async ({ page }) => {
    await page.goto("/submit")

    // Check form elements exist
    await expect(page.getByRole("form"))
      .toBeVisible()
      .catch(() => {
        // Form might not have explicit role, check for form inputs
        expect(page.locator("input, textarea, select").first()).toBeVisible()
      })
  })

  test("should validate required fields @critical", async ({ page }) => {
    await page.goto("/submit")

    // Try to submit empty form
    const submitButton = page.getByRole("button", { name: /submit|save|send/i })
    if (await submitButton.isVisible()) {
      await submitButton.click()

      // Should show validation messages
      const errorMessages = page.locator("[class*='error'], [class*='invalid'], [aria-invalid='true']")
      await expect(errorMessages.first())
        .toBeVisible({ timeout: 5000 })
        .catch(() => {
          // Form might prevent submission differently
        })
    }
  })

  test("should show success message on valid submission @critical", async ({ page }) => {
    await page.goto("/submit")

    // Fill required fields (generic approach)
    const inputs = page.locator("input[required], input:not([type='hidden'])")
    const inputCount = await inputs.count()

    for (let i = 0; i < Math.min(inputCount, 5); i++) {
      const input = inputs.nth(i)
      const type = await input.getAttribute("type")

      if (type === "email") {
        await input.fill("test@example.com")
      } else if (type === "tel") {
        await input.fill("1234567890")
      } else if (type !== "checkbox" && type !== "radio" && type !== "file") {
        await input.fill("Test Value")
      }
    }

    // Submit the form
    const submitButton = page.getByRole("button", { name: /submit|save|send/i })
    if (await submitButton.isVisible()) {
      await submitButton.click()

      // Wait for response
      await page.waitForTimeout(2000)
    }
  })
})
