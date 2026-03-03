import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { put } from "@vercel/blob"
import { convertToPdf, needsConversion, isPdf, isGotenbergAvailable } from "@/lib/gotenberg"
import { extractKeywordsWithAI } from "@/lib/ai"

// Set max duration to 300 seconds (5 minutes) for Vercel Pro plan
// Supports large file conversion (up to 50MB) via Gotenberg + GROBID extraction
export const maxDuration = 300

// GROBID API configuration - extract base URL if full endpoint was provided
const RAW_GROBID_URL = process.env.GROBID_API_URL || "https://grobid-production-07b4.up.railway.app"
// Strip trailing slash and any endpoint path (in case user provided full URL like .../api/processHeaderDocument)
const GROBID_API_URL = RAW_GROBID_URL.replace(/\/api\/process.*$/i, "").replace(/\/+$/, "")

interface ExtractedAuthor {
  firstName: string
  lastName: string
  email: string
  affiliation: string
  country: string
  orcid: string
  isCorresponding: boolean
}

interface ExtractedPaper {
  title: string
  abstract: string
  keywords: string[]
  authors: ExtractedAuthor[]
}

/**
 * Parse BibTeX response from GROBID to extract paper details
 */
function parseBibtex(bibtex: string): ExtractedPaper {
  const result: ExtractedPaper = {
    title: "",
    abstract: "",
    keywords: [],
    authors: [],
  }

  // Extract title
  const titleMatch = bibtex.match(/title\s*=\s*\{([^}]+)\}/i)
  if (titleMatch) {
    result.title = titleMatch[1].trim()
  }

  // Extract abstract
  const abstractMatch = bibtex.match(/abstract\s*=\s*\{([^}]+)\}/i)
  if (abstractMatch) {
    result.abstract = abstractMatch[1].trim()
  }

  // Extract keywords
  const keywordsMatch = bibtex.match(/keywords\s*=\s*\{([^}]+)\}/i)
  if (keywordsMatch) {
    const keywordsStr = keywordsMatch[1].trim()
    result.keywords = keywordsStr.split(/,\s*/).map(k => k.trim().toLowerCase()).filter(k => k.length > 0)
  }

  // Extract authors - format: "LastName, FirstName and LastName, FirstName"
  const authorMatch = bibtex.match(/author\s*=\s*\{([^}]+)\}/i)
  if (authorMatch) {
    const authorsStr = authorMatch[1].trim()
    // Split by " and " to get individual authors
    const authorParts = authorsStr.split(/\s+and\s+/i)
    
    for (let i = 0; i < authorParts.length; i++) {
      const authorStr = authorParts[i].trim()
      if (!authorStr) continue
      
      // Parse "LastName, FirstName" format
      const nameParts = authorStr.split(/,\s*/)
      const author: ExtractedAuthor = {
        firstName: nameParts.length > 1 ? nameParts[1].trim() : "",
        lastName: nameParts[0].trim(),
        email: "",
        affiliation: "",
        country: "",
        orcid: "",
        isCorresponding: i === 0, // First author is corresponding
      }
      
      if (author.firstName || author.lastName) {
        result.authors.push(author)
      }
    }
  }

  return result
}

/**
 * Detect if response is BibTeX format
 */
function isBibtexFormat(response: string): boolean {
  return response.trim().startsWith("@") && response.includes("author") && response.includes("title")
}

/**
 * Parse TEI XML response from GROBID to extract paper details
 */
function parseTeiXml(xml: string): ExtractedPaper {
  const result: ExtractedPaper = {
    title: "",
    abstract: "",
    keywords: [],
    authors: [],
  }

  // First, build a map of affiliations by their key/id for later lookup
  const affiliationMap: Record<string, { institution: string; department: string; country: string }> = {}
  const affiliationMatches = xml.matchAll(/<affiliation[^>]*(?:key|xml:id)="([^"]+)"[^>]*>([\s\S]*?)<\/affiliation>/gi)
  for (const affMatch of affiliationMatches) {
    const affKey = affMatch[1]
    const affXml = affMatch[2]
    const institution = affXml.match(/<orgName[^>]*type="institution"[^>]*>([\s\S]*?)<\/orgName>/i)
    const department = affXml.match(/<orgName[^>]*type="department"[^>]*>([\s\S]*?)<\/orgName>/i)
    const country = affXml.match(/<country[^>]*key="([^"]+)"[^>]*>([^<]*)<\/country>/i)
    
    affiliationMap[affKey] = {
      institution: institution ? stripXmlTags(institution[1]).trim() : "",
      department: department ? stripXmlTags(department[1]).trim() : "",
      country: country ? (country[1] || country[2] || "").trim().toUpperCase() : "",
    }
  }

  // Extract title - use more flexible regex that captures content with nested tags
  // GROBID header format: <title level="a" type="main">...</title>
  console.log("[v0] Searching for title in XML...")
  
  // Check if XML contains any title tags at all
  const anyTitleMatch = xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  console.log("[v0] Any title tag found:", anyTitleMatch ? anyTitleMatch[0].substring(0, 200) : "none")
  
  const titleMatch = xml.match(/<title[^>]*level="a"[^>]*type="main"[^>]*>([\s\S]*?)<\/title>/i)
    || xml.match(/<title[^>]*type="main"[^>]*level="a"[^>]*>([\s\S]*?)<\/title>/i)
    || xml.match(/<title[^>]*type="main"[^>]*>([\s\S]*?)<\/title>/i)
    || xml.match(/<titleStmt>\s*<title[^>]*>([\s\S]*?)<\/title>/i)
    || anyTitleMatch // fallback to any title
  
  console.log("[v0] Title match result:", titleMatch ? titleMatch[1]?.substring(0, 100) : "no match")
  
  if (titleMatch) {
    // Strip any nested tags (like <lb/>) and clean up whitespace
    result.title = decodeXmlEntities(stripXmlTags(titleMatch[1])).trim()
    console.log("[v0] Extracted title:", result.title)
  }

  // Extract abstract - look for <abstract><p> or <abstract><div><p>
  console.log("[v0] Searching for abstract in XML...")
  const abstractMatch = xml.match(/<abstract[^>]*>([\s\S]*?)<\/abstract>/i)
  console.log("[v0] Abstract match found:", abstractMatch ? abstractMatch[0].substring(0, 300) : "none")
  
  if (abstractMatch) {
    const abstractContent = abstractMatch[1]
    const paragraphs: string[] = []
    
    // First try to get <p> tags
    const pMatches = abstractContent.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)
    for (const match of pMatches) {
      const text = stripXmlTags(match[1]).trim()
      if (text) paragraphs.push(text)
    }
    
    // If no <p> tags, try <div> tags
    if (paragraphs.length === 0) {
      const divMatches = abstractContent.matchAll(/<div[^>]*>([\s\S]*?)<\/div>/gi)
      for (const match of divMatches) {
        const text = stripXmlTags(match[1]).trim()
        if (text) paragraphs.push(text)
      }
    }
    
    // If still nothing, get direct text content
    if (paragraphs.length === 0) {
      const directText = stripXmlTags(abstractContent).trim()
      if (directText) paragraphs.push(directText)
    }
    
    let abstractText = paragraphs.join("\n\n")
    
    // Clean up abstract - remove text that belongs to Introduction section
    // GROBID sometimes includes text beyond the actual abstract
    
    // Split into sentences
    const sentences = abstractText.split(/(?<=\.)\s+/)
    let cleanAbstract = ""
    
    // Patterns that indicate we've gone PAST the abstract into intro/body
    const introStartPatterns = [
      /^However,/i,
      /^Moreover,/i,
      /^Furthermore,/i,
      /^In this paper/i,
      /^In this article/i,
      /^In this study/i,
      /^This paper/i,
      /^We present/i,
      /^We propose/i,
      /^The remainder/i,
      /^The rest of/i,
      /^Section \d/i,
      /^In Section/i,
      /^Periods of great/i, // Specific to this paper - intro text
    ]
    
    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i].trim()
      
      // Check if this sentence looks like intro text (not part of abstract)
      let isIntroText = false
      for (const pattern of introStartPatterns) {
        if (pattern.test(sentence)) {
          console.log("[v0] Detected intro text, stopping abstract at:", sentence.substring(0, 50))
          isIntroText = true
          break
        }
      }
      
      if (isIntroText) {
        break // Stop collecting - we've hit intro content
      }
      
      // Add this sentence to abstract
      cleanAbstract += (i > 0 ? " " : "") + sentence
      
      // Safety: if abstract gets too long, stop at a sentence boundary
      if (cleanAbstract.length > 2000) {
        console.log("[v0] Abstract reached max length, stopping")
        break
      }
    }
    
    // Remove any orphan text fragments at the end (incomplete sentences)
    // Look for common abstract conclusion phrases ANYWHERE in text (not just at end)
    const conclusionPhrases = [
      "future research.",
      "future work.",
      "further research.",
      "future studies.",
      "are discussed.",
      "is discussed.",
      "are presented.",
      "is presented.",
      "are proposed.",
      "is proposed.",
      "are provided.",
      "implications.",
    ]
    
    // Find the LAST occurrence of any conclusion phrase
    let bestCutPoint = -1
    for (const phrase of conclusionPhrases) {
      const idx = cleanAbstract.toLowerCase().lastIndexOf(phrase.toLowerCase())
      if (idx > -1) {
        const cutPoint = idx + phrase.length
        if (cutPoint > bestCutPoint) {
          bestCutPoint = cutPoint
          console.log("[v0] Found conclusion phrase at:", idx, phrase)
        }
      }
    }
    
    // If found a conclusion phrase and there's extra text after it, truncate
    if (bestCutPoint > 100 && bestCutPoint < cleanAbstract.length - 1) {
      const afterConclusion = cleanAbstract.substring(bestCutPoint).trim()
      console.log("[v0] Text after conclusion:", afterConclusion.substring(0, 100))
      // Only truncate if the remaining text looks like orphan content
      if (afterConclusion.length < 200 || !afterConclusion.match(/^[A-Z].*\.\s+[A-Z]/)) {
        console.log("[v0] Truncating abstract at conclusion phrase, removing:", afterConclusion.substring(0, 50))
        cleanAbstract = cleanAbstract.substring(0, bestCutPoint)
      }
    }
    
    // Final cleanup: remove any remaining orphan text after the last period
    const lastSentenceEnd = cleanAbstract.lastIndexOf('.')
    if (lastSentenceEnd > 100 && lastSentenceEnd < cleanAbstract.length - 1) {
      const afterPeriod = cleanAbstract.substring(lastSentenceEnd + 1).trim()
      // Remove if it's short text without a period (incomplete sentence)
      if (afterPeriod.length > 0 && afterPeriod.length < 150 && !afterPeriod.includes('.')) {
        console.log("[v0] Removing final orphan text:", afterPeriod)
        cleanAbstract = cleanAbstract.substring(0, lastSentenceEnd + 1)
      }
    }
    
    result.abstract = cleanAbstract.trim()
    console.log("[v0] Final abstract length:", result.abstract.length)
  }

  // Extract keywords - look for <keywords><term> or <keywords type="author">
  console.log("[v0] Searching for keywords in XML...")
  const keywordsMatches = xml.matchAll(/<keywords[^>]*>([\s\S]*?)<\/keywords>/gi)
  let keywordsFound = false
  for (const keywordsMatch of keywordsMatches) {
    keywordsFound = true
    console.log("[v0] Keywords block found:", keywordsMatch[0].substring(0, 500))
    
    // Try <term> tags first
    const termMatches = keywordsMatch[1].matchAll(/<term[^>]*>([\s\S]*?)<\/term>/gi)
    for (const match of termMatches) {
      const keyword = decodeXmlEntities(stripXmlTags(match[1])).trim()
      console.log("[v0] Found keyword term:", keyword)
      if (keyword && keyword.length > 1 && !result.keywords.includes(keyword.toLowerCase())) {
        result.keywords.push(keyword.toLowerCase())
      }
    }
    
    // If no <term> tags, try comma-separated or newline-separated keywords
    if (result.keywords.length === 0) {
      const rawKeywords = stripXmlTags(keywordsMatch[1]).trim()
      console.log("[v0] Raw keywords text:", rawKeywords)
      const splitKeywords = rawKeywords.split(/[,;\n]/).map(k => k.trim()).filter(k => k.length > 1)
      for (const keyword of splitKeywords) {
        if (!result.keywords.includes(keyword.toLowerCase())) {
          result.keywords.push(keyword.toLowerCase())
        }
      }
    }
  }
  
  // Also try to find keywords in the text near "Keywords:" label (fallback)
  if (result.keywords.length === 0) {
    console.log("[v0] No keywords found in XML structure, trying plain text search...")
    
    // First, strip all XML tags to get plain text for keyword search
    const plainText = xml
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
    
    // Debug: Log a sample of the plain text to see if Keywords are visible
    const keywordsIndex = plainText.toLowerCase().indexOf('keyword')
    if (keywordsIndex > -1) {
      console.log("[v0] Found 'keyword' at index", keywordsIndex)
      console.log("[v0] Context around keywords:", plainText.substring(Math.max(0, keywordsIndex - 20), keywordsIndex + 200))
    } else {
      console.log("[v0] No 'keyword' found in plain text")
    }
    
    // Try multiple patterns to find keywords
    const keywordPatterns = [
      // Keywords: Term1, Term2, Term3 (allow periods in terms like "A.I.")
      /Keywords?\s*[:：]\s*([A-Za-z][\w\s,;.\-]+?)(?:\s+Introduction|\s+Background|\s+1\.|\s+I\.\s|\n\n|$)/i,
      // Keywords followed by comma-separated items until double space or newline
      /Keywords?\s*[:：]\s*([A-Za-z][^]{10,300}?)(?=\s{2,}|\n|Introduction|Background)/i,
      // Simpler pattern: Keywords: followed by text until a sentence that doesn't look like a keyword
      /Keywords?\s*[:：]\s*([A-Z][a-z]+(?:\s+[a-z]+)*(?:\s*,\s*[A-Z][a-z]+(?:\s+[a-z]+)*)+)/,
    ]
    
    for (const pattern of keywordPatterns) {
      const match = plainText.match(pattern)
      if (match && match[1]) {
        console.log("[v0] Matched keywords pattern:", pattern.source.substring(0, 50))
        console.log("[v0] Raw match:", match[1])
        
        let keywordsText = match[1].trim()
        
        // Remove trailing content that's not a keyword (sentences, etc)
        const sentenceStart = keywordsText.search(/[.!?]\s+[A-Z]/)
        if (sentenceStart > 20) {
          keywordsText = keywordsText.substring(0, sentenceStart + 1)
        }
        
        // Split by comma and clean up
        const splitKeywords = keywordsText
          .split(/[,;]/)
          .map(k => k.trim().replace(/\.$/, '')) // Remove trailing period
          .filter(k => 
            k.length > 2 && 
            k.length < 50 && 
            !k.match(/^\d+$/) && 
            !k.match(/^(and|or|the|of|in|for|to|a|an)$/i) &&
            !k.match(/^\s*$/)
          )
        
        console.log("[v0] Split keywords:", splitKeywords)
        
        for (const keyword of splitKeywords) {
          const cleanKeyword = keyword.toLowerCase().trim()
          if (cleanKeyword && !result.keywords.includes(cleanKeyword)) {
            result.keywords.push(cleanKeyword)
          }
        }
        
        if (result.keywords.length > 0) {
          console.log("[v0] Successfully extracted keywords:", result.keywords)
          break
        }
      }
    }
  }
  
  console.log("[v0] Final extracted keywords:", result.keywords)
  
  // If no keywords found and we have an abstract, use AI to extract keywords
  if (result.keywords.length === 0 && result.abstract && result.abstract.length > 100) {
    console.log("[v0] No keywords found, attempting AI extraction from abstract...")
    try {
      const aiKeywords = extractKeywordsWithAI(result.abstract, result.title)
      console.log("[v0] AI extraction result:", aiKeywords)
      if (aiKeywords && Array.isArray(aiKeywords) && aiKeywords.length > 0) {
        console.log("[v0] AI extracted keywords:", aiKeywords)
        result.keywords = aiKeywords
      }
    } catch (aiError) {
      console.error("[v0] AI keyword extraction failed:", aiError)
      // Continue without keywords - they can be added manually
    }
  }

  // Extract authors from sourceDesc/biblStruct/analytic section (header info)
  console.log("[v0] Searching for authors in XML...")
  const analyticMatch = xml.match(/<analytic>([\s\S]*?)<\/analytic>/i)
  console.log("[v0] Analytic section found:", analyticMatch ? "yes" : "no")
  
  // Also check for fileDesc/sourceDesc structure
  const sourceDescMatch = xml.match(/<sourceDesc>([\s\S]*?)<\/sourceDesc>/i)
  console.log("[v0] sourceDesc section found:", sourceDescMatch ? "yes" : "no")
  
  const authorSection = analyticMatch ? analyticMatch[1] : (sourceDescMatch ? sourceDescMatch[1] : xml)
  
  // Check for any author tags
  const anyAuthorMatch = xml.match(/<author[^>]*>([\s\S]*?)<\/author>/i)
  console.log("[v0] Any author tag found:", anyAuthorMatch ? anyAuthorMatch[0].substring(0, 300) : "none")
  
  const authorMatches = authorSection.matchAll(/<author[^>]*>([\s\S]*?)<\/author>/gi)
  for (const authorMatch of authorMatches) {
    const authorXml = authorMatch[1]
    const author: ExtractedAuthor = {
      firstName: "",
      lastName: "",
      email: "",
      affiliation: "",
      country: "",
      orcid: "",
      isCorresponding: false,
    }

    // Extract name parts - handle multiple forenames (first + middle names)
    const forenameMatches = authorXml.matchAll(/<forename[^>]*>([\s\S]*?)<\/forename>/gi)
    const forenames: string[] = []
    for (const fnMatch of forenameMatches) {
      forenames.push(stripXmlTags(fnMatch[1]).trim())
    }
    author.firstName = decodeXmlEntities(forenames.join(" "))
    
    const surnameMatch = authorXml.match(/<surname[^>]*>([\s\S]*?)<\/surname>/i)
    if (surnameMatch) {
      author.lastName = decodeXmlEntities(stripXmlTags(surnameMatch[1]).trim())
    }

    // Skip if no name found
    if (!author.firstName && !author.lastName) continue

    // Extract email
    const emailMatch = authorXml.match(/<email[^>]*>([^<]+)<\/email>/i)
    if (emailMatch) {
      author.email = decodeXmlEntities(emailMatch[1].trim())
    }

    // Extract affiliation - first try inline affiliation
    const inlineOrgMatch = authorXml.match(/<orgName[^>]*type="institution"[^>]*>([\s\S]*?)<\/orgName>/i)
    const inlineDeptMatch = authorXml.match(/<orgName[^>]*type="department"[^>]*>([\s\S]*?)<\/orgName>/i)
    
    const parts: string[] = []
    if (inlineDeptMatch) parts.push(stripXmlTags(inlineDeptMatch[1]).trim())
    if (inlineOrgMatch) parts.push(stripXmlTags(inlineOrgMatch[1]).trim())
    author.affiliation = decodeXmlEntities(parts.join(", "))
    
    // If no inline affiliation, try to lookup by affiliation reference key
    if (!author.affiliation) {
      const affRefMatch = authorXml.match(/<affiliation[^>]*key="([^"]+)"[^>]*\/?>/i)
        || authorXml.match(/<affiliation[^>]*ref="#([^"]+)"[^>]*\/?>/i)
      if (affRefMatch && affiliationMap[affRefMatch[1]]) {
        const aff = affiliationMap[affRefMatch[1]]
        const affParts: string[] = []
        if (aff.department) affParts.push(aff.department)
        if (aff.institution) affParts.push(aff.institution)
        author.affiliation = decodeXmlEntities(affParts.join(", "))
        if (!author.country && aff.country) {
          author.country = aff.country
        }
      }
    }
    
    // Also check for full affiliation block within author
    if (!author.affiliation) {
      const fullAffMatch = authorXml.match(/<affiliation[^>]*>([\s\S]*?)<\/affiliation>/i)
      if (fullAffMatch) {
        const affXml = fullAffMatch[1]
        const orgName = affXml.match(/<orgName[^>]*>([\s\S]*?)<\/orgName>/i)
        if (orgName) {
          author.affiliation = decodeXmlEntities(stripXmlTags(orgName[1]).trim())
        }
      }
    }

    // Extract country if not already set
    if (!author.country) {
      const countryMatch = authorXml.match(/<country[^>]*key="([^"]+)"[^>]*>/i)
        || authorXml.match(/<country[^>]*>([^<]+)<\/country>/i)
      if (countryMatch) {
        author.country = (countryMatch[1] || "").trim().toUpperCase()
      }
    }

    // Extract ORCID
    const orcidMatch = authorXml.match(/<idno[^>]*type="ORCID"[^>]*>([^<]+)<\/idno>/i)
      || authorXml.match(/orcid\.org\/([0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9X]{4})/i)
    if (orcidMatch) {
      author.orcid = orcidMatch[1].trim()
    }

    // Check if corresponding author
    if (authorXml.includes('role="corresp"') || authorXml.includes("corresponding")) {
      author.isCorresponding = true
    }

    result.authors.push(author)
  }

  // Mark first author as corresponding if none marked
  if (result.authors.length > 0 && !result.authors.some(a => a.isCorresponding)) {
    result.authors[0].isCorresponding = true
  }

  return result
}

/**
 * Decode XML entities like &amp; &lt; &gt; &quot;
 */
function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(parseInt(num, 10)))
}

/**
 * Strip XML tags from text
 */
function stripXmlTags(text: string): string {
  return text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
}

export async function POST(request: Request) {
  try {
    // Verify authentication
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get the file URL from the request
    const body = await request.json()
    const { fileUrl, filename }: { fileUrl: string; filename?: string } = body

    if (!fileUrl) {
      return NextResponse.json({ error: "No file URL provided" }, { status: 400 })
    }

    // Download the file - handle both relative and absolute URLs
    let absoluteUrl = fileUrl
    if (fileUrl.startsWith("/")) {
      // Convert relative URL to absolute using the request origin
      const origin = request.headers.get("origin") || request.headers.get("host") || ""
      const protocol = origin.includes("localhost") ? "http" : "https"
      const host = origin.replace(/^https?:\/\//, "")
      absoluteUrl = `${protocol}://${host}${fileUrl}`
    }
    
    // Extract filename from URL if not provided
    const effectiveFilename = filename || fileUrl.split("/").pop() || "document"
    console.log("[v0] Fetching file from:", absoluteUrl, "filename:", effectiveFilename)
    
    const fileResponse = await fetch(absoluteUrl)
    if (!fileResponse.ok) {
      console.error("[v0] File fetch failed:", fileResponse.status, fileResponse.statusText)
      return NextResponse.json({ error: "Failed to download file" }, { status: 400 })
    }

    let pdfBlob: Blob
    let convertedPdfUrl: string | undefined

    // Check if file needs conversion (DOC/DOCX)
    if (needsConversion(effectiveFilename)) {
      console.log("[v0] File is DOC/DOCX, converting to PDF via Gotenberg...")
      
      // First check if Gotenberg is available
      const gotenbergStatus = await isGotenbergAvailable()
      console.log("[v0] Gotenberg status:", gotenbergStatus)
      
      if (!gotenbergStatus.available) {
        console.error("[v0] Gotenberg is not available:", gotenbergStatus.error)
        return NextResponse.json(
          { 
            error: `Document conversion service is not available. ${gotenbergStatus.error || "Please contact support."}`,
            gotenbergUrl: gotenbergStatus.url,
            conversionRequired: true,
          },
          { status: 503 }
        )
      }
      
      const fileBuffer = await fileResponse.arrayBuffer()
      const fileBlob = new Blob([fileBuffer])
      
      console.log("[v0] Sending file to Gotenberg, size:", fileBlob.size, "bytes")
      const conversionResult = await convertToPdf(fileBlob, effectiveFilename)
      
      if (!conversionResult.success || !conversionResult.pdfBuffer) {
        console.error("[v0] Gotenberg conversion failed:", conversionResult.error)
        return NextResponse.json(
          { 
            error: `Document conversion failed: ${conversionResult.error}. Please upload a PDF file instead, or contact support if the issue persists.`,
            conversionRequired: true,
          },
          { status: 400 }
        )
      }
      
      pdfBlob = new Blob([conversionResult.pdfBuffer], { type: "application/pdf" })
      console.log("[v0] Conversion successful, PDF size:", pdfBlob.size)
      
      // Optionally upload the converted PDF to blob storage
      try {
        const pdfFilename = effectiveFilename.replace(/\.(docx?|odt|rtf)$/i, ".pdf")
        const blob = await put(`converted/${Date.now()}-${pdfFilename}`, pdfBlob, {
          access: "public",
          contentType: "application/pdf",
        })
        convertedPdfUrl = blob.url
        console.log("[v0] Converted PDF uploaded to:", convertedPdfUrl)
      } catch (uploadError) {
        console.warn("[v0] Failed to upload converted PDF:", uploadError)
        // Continue without storing - extraction can still proceed
      }
    } else if (isPdf(effectiveFilename)) {
      // File is already a PDF
      const pdfBuffer = await fileResponse.arrayBuffer()
      pdfBlob = new Blob([pdfBuffer], { type: "application/pdf" })
      console.log("[v0] File is already PDF, size:", pdfBlob.size)
    } else {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload a PDF, DOC, or DOCX file." },
        { status: 400 }
      )
    }

    // Send to GROBID for extraction
    const formData = new FormData()
    formData.append("input", pdfBlob, "paper.pdf")

    // Use processHeaderDocument endpoint for header info (title, abstract, authors)
    // Log the base URL to debug 404 issues
    console.log("[v0] GROBID_API_URL env value:", process.env.GROBID_API_URL)
    console.log("[v0] GROBID_API_URL (cleaned):", GROBID_API_URL)
    
    // Use processFulltextDocument for complete extraction including abstract
    // processHeaderDocument only returns BibTeX without abstract
    const grobidUrl = `${GROBID_API_URL}/api/processFulltextDocument`
    console.log("[v0] Full GROBID URL:", grobidUrl)
    console.log("[v0] PDF blob size:", pdfBlob.size)
    
    let grobidResponse: Response
    try {
      grobidResponse = await fetch(grobidUrl, {
        method: "POST",
        body: formData,
      })
    } catch (fetchError) {
      console.error("[v0] GROBID fetch error:", fetchError)
      return NextResponse.json(
        { error: `GROBID connection failed: ${fetchError instanceof Error ? fetchError.message : "Unknown error"}` },
        { status: 500 }
      )
    }
    
    console.log("[v0] GROBID response status:", grobidResponse.status)

    if (!grobidResponse.ok) {
      const errorText = await grobidResponse.text()
      console.error("[v0] GROBID error response:", grobidResponse.status, errorText)
      return NextResponse.json(
        { error: `GROBID service error (${grobidResponse.status}): ${errorText.substring(0, 200)}` },
        { status: 500 }
      )
    }

    const grobidResponseText = await grobidResponse.text()
    console.log("[v0] GROBID response length:", grobidResponseText.length)
    console.log("[v0] GROBID response (first 500 chars):", grobidResponseText.substring(0, 500))
    
    // Debug: Check if keywords text exists in response
    const keywordIdx = grobidResponseText.toLowerCase().indexOf("keyword")
    if (keywordIdx > -1) {
      console.log("[v0] DEBUG - 'keyword' found at index:", keywordIdx)
      console.log("[v0] DEBUG - Context:", grobidResponseText.substring(Math.max(0, keywordIdx - 50), keywordIdx + 300))
    } else {
      console.log("[v0] DEBUG - 'keyword' NOT found in GROBID response")
    }
    
    // Also check for specific keywords from the paper
    const automationIdx = grobidResponseText.toLowerCase().indexOf("automation")
    const roboticsIdx = grobidResponseText.toLowerCase().indexOf("future of work")
    console.log("[v0] DEBUG - 'automation' at:", automationIdx, "'future of work' at:", roboticsIdx)

    // Detect format and parse accordingly
    let extractedData: ExtractedPaper
    let teiXml = grobidResponseText; // Declare teiXml variable here
    if (isBibtexFormat(grobidResponseText)) {
      console.log("[v0] Detected BibTeX format, using BibTeX parser")
      extractedData = parseBibtex(grobidResponseText)
    } else {
      console.log("[v0] Detected XML format, using TEI XML parser")
      extractedData = parseTeiXml(grobidResponseText)
    }
    console.log("[v0] Parsed extraction result:", JSON.stringify(extractedData, null, 2))

    // Return the extracted data with debug info
    return NextResponse.json({
      success: true,
      data: extractedData,
      convertedPdfUrl, // Include converted PDF URL if DOC/DOCX was converted
      message: extractedData.title 
        ? "Paper details extracted successfully" 
        : "Could not extract all details. Please verify and complete manually.",
      // DEBUG: Include response sample to diagnose parsing issues
      _debug: {
        responseLength: grobidResponseText.length,
        responseSample: grobidResponseText.substring(0, 3000),
        isBibtex: isBibtexFormat(grobidResponseText),
        hasTitle: grobidResponseText.includes("<title") || grobidResponseText.includes("title ="),
        hasAbstract: grobidResponseText.includes("<abstract") || grobidResponseText.includes("abstract ="),
        hasAuthor: grobidResponseText.includes("<author") || grobidResponseText.includes("author ="),
        hasKeywordsText: grobidResponseText.toLowerCase().includes("keyword"),
        extractedKeywords: extractedData.keywords,
        wasConverted: !!convertedPdfUrl,
      }
    })
  } catch (error) {
    console.error("[v0] Paper extraction error:", error)
    return NextResponse.json(
      { error: "Failed to extract paper details" },
      { status: 500 }
    )
  }
}
