/**
 * Gotenberg client for document conversion
 * 
 * Gotenberg is a Docker-based API for converting documents to PDF.
 * Deploy to Railway using: ghcr.io/gotenberg/gotenberg:8
 * 
 * @see https://gotenberg.dev/docs/routes
 */

const GOTENBERG_URL = process.env.GOTENBERG_URL || "http://localhost:3000"

export interface ConversionResult {
  success: boolean
  pdfBuffer?: Buffer
  error?: string
}

/**
 * Convert DOC/DOCX file to PDF using Gotenberg's LibreOffice route
 * 
 * Timeout is set to 180 seconds (3 minutes) to handle large files up to 50MB
 * For a 50MB DOCX with complex formatting, conversion can take 1-2 minutes
 */
export async function convertToPdf(
  file: File | Blob,
  filename: string,
  timeoutSeconds: number = 180 // 3 minutes default for large files
): Promise<ConversionResult> {
  try {
    const gotenbergUrl = process.env.GOTENBERG_URL
    
    if (!gotenbergUrl) {
      console.warn("[Gotenberg] GOTENBERG_URL not configured, skipping conversion")
      return {
        success: false,
        error: "Gotenberg service not configured. Please set GOTENBERG_URL environment variable.",
      }
    }

    // Normalize URL - remove trailing slash if present
    const baseUrl = gotenbergUrl.replace(/\/$/, "")
    const conversionEndpoint = `${baseUrl}/forms/libreoffice/convert`
    
    console.log("[Gotenberg] Converting file:", filename, "size:", file.size)
    console.log("[Gotenberg] Using endpoint:", conversionEndpoint)

    const formData = new FormData()
    formData.append("files", file, filename)

    // Create abort controller for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutSeconds * 1000)

    // Gotenberg LibreOffice conversion endpoint
    const response = await fetch(conversionEndpoint, {
      method: "POST",
      body: formData,
      signal: controller.signal,
      headers: {
        // Gotenberg-specific timeout header (in seconds) - tells Gotenberg how long to wait
        "Gotenberg-Wait-Timeout": String(timeoutSeconds),
        "Gotenberg-Output-Filename": filename.replace(/\.(docx?|odt|rtf)$/i, ".pdf"),
      },
    })

    clearTimeout(timeoutId)
    
    console.log("[Gotenberg] Response status:", response.status)

    if (!response.ok) {
      const errorText = await response.text()
      console.error("[Gotenberg] Conversion failed:", response.status, errorText)
      
      // Provide helpful error messages based on status code
      let errorMessage = `Conversion failed: ${response.status}`
      if (response.status === 404) {
        errorMessage = `Gotenberg service not found at ${conversionEndpoint}. Please verify your GOTENBERG_URL is correct and the service is running.`
      } else if (response.status === 503) {
        errorMessage = "Gotenberg service is temporarily unavailable. Please try again."
      } else if (response.status === 504) {
        errorMessage = "Conversion timed out. The file may be too large or complex."
      } else if (errorText) {
        errorMessage += `: ${errorText}`
      }
      
      return {
        success: false,
        error: errorMessage,
      }
    }

    const pdfBuffer = Buffer.from(await response.arrayBuffer())
    
    return {
      success: true,
      pdfBuffer,
    }
  } catch (error) {
    console.error("[Gotenberg] Error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown conversion error",
    }
  }
}

/**
 * Check if Gotenberg service is available
 * Uses the root endpoint since /health returns JSON which some fetch implementations handle differently
 */
export async function isGotenbergAvailable(): Promise<{ available: boolean; url?: string; error?: string }> {
  const gotenbergUrl = process.env.GOTENBERG_URL
  
  if (!gotenbergUrl) {
    return { available: false, error: "GOTENBERG_URL not configured" }
  }

  const baseUrl = gotenbergUrl.replace(/\/$/, "")

  try {
    // Try the root endpoint first - it returns a simple text response
    console.log("[Gotenberg] Checking availability at:", baseUrl)
    const response = await fetch(baseUrl, {
      method: "GET",
      signal: AbortSignal.timeout(30000), // 30 seconds for health check
    })
    console.log("[Gotenberg] Root endpoint response:", response.status)
    
    if (response.ok) {
      return { available: true, url: baseUrl }
    }
    
    // If root fails, try health endpoint
    const healthResponse = await fetch(`${baseUrl}/health`, {
      method: "GET", 
      signal: AbortSignal.timeout(30000), // 30 seconds for health check
    })
    console.log("[Gotenberg] Health endpoint response:", healthResponse.status)
    
    return { available: healthResponse.ok, url: baseUrl }
  } catch (error) {
    console.error("[Gotenberg] Availability check failed:", error)
    return { 
      available: false, 
      url: baseUrl,
      error: error instanceof Error ? error.message : "Unknown error" 
    }
  }
}

/**
 * Check if file needs conversion (is a Word document)
 */
export function needsConversion(filename: string): boolean {
  const ext = filename.toLowerCase().split(".").pop()
  return ["doc", "docx", "odt", "rtf"].includes(ext || "")
}

/**
 * Check if file is a PDF
 */
export function isPdf(filename: string): boolean {
  return filename.toLowerCase().endsWith(".pdf")
}
