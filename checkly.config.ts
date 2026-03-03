import { defineConfig } from "checkly"

export default defineConfig({
  projectName: "IFERP Platform",
  logicalId: "iferp-platform-monitoring",
  repoUrl: "https://github.com/your-org/iferp-platform",

  checks: {
    // Point to Playwright config
    playwrightConfigPath: "./playwright.config.ts",

    // Define Playwright test suites to run as monitors
    playwrightChecks: [
      {
        name: "Critical User Flows",
        logicalId: "critical-user-flows",
        // Only run tests tagged with @critical
        pwTags: ["@critical"],
      },
      {
        name: "Authentication Flows",
        logicalId: "auth-flows",
        pwTags: ["@auth"],
      },
      {
        name: "Smoke Tests",
        logicalId: "smoke-tests",
        pwTags: ["@smoke"],
      },
    ],

    // Default settings for all checks
    activated: true,
    muted: false,
    runtimeId: "2024.02",

    // Run from multiple locations
    locations: ["us-east-1", "eu-west-1", "ap-southeast-1"],

    // Check frequency (in minutes)
    frequency: 10,

    // Browser check specific settings
    browserChecks: {
      testMatch: "**/*.check.ts",
    },
  },

  cli: {
    runLocation: "us-east-1",
    privateRunLocation: "private-location",
  },
})
