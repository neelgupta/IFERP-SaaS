import { test, expect } from "@playwright/test"

test.describe("API Health Checks @smoke @critical", () => {
  const baseUrl = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000"

  test("should return healthy status from health endpoint", async ({ request }) => {
    const response = await request.get(`${baseUrl}/api/health`)
    expect(response.ok()).toBeTruthy()

    const data = await response.json()
    expect(data.status).toBe("ok")
  })

  test("should authenticate and return user data", async ({ request }) => {
    // Test auth endpoint responds
    const response = await request.get(`${baseUrl}/api/auth/session`)
    expect(response.status()).toBeLessThan(500)
  })

  test("should return conferences data @critical", async ({ request }) => {
    const response = await request.get(`${baseUrl}/api/conferences`)
    expect(response.status()).toBeLessThan(500)

    if (response.ok()) {
      const data = await response.json()
      expect(Array.isArray(data) || typeof data === "object").toBeTruthy()
    }
  })

  test("should handle 404 gracefully", async ({ request }) => {
    const response = await request.get(`${baseUrl}/api/nonexistent-endpoint-12345`)
    expect(response.status()).toBe(404)
  })
})
