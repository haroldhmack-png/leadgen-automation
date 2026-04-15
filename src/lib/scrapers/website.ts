import axios from 'axios'
import * as cheerio from 'cheerio'

export interface WebsiteData {
  url: string
  ogSiteName?: string
  title?: string
  description?: string
  keywords?: string[]
  phone?: string
  email?: string
  address?: string
  services?: string[]
}

const DELAY_MS = 2000

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export async function scrapeWebsite(url: string, maxPages = 3): Promise<WebsiteData | null> {
  const baseUrl = new URL(url).origin
  
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LeadGenBot/1.0',
      },
      timeout: 10000,
    })

    const $ = cheerio.load(response.data)
    const data: WebsiteData = { url }

    data.ogSiteName = $('meta[property="og:site_name"]').attr('content') || undefined
    data.title = $('title').text() || $('meta[property="og:title"]').attr('content') || undefined
    data.description = $('meta[name="description"]').attr('content') || 
      $('meta[property="og:description"]').attr('content') || undefined

    const keywords = $('meta[name="keywords"]').attr('content')
    if (keywords) {
      data.keywords = keywords.split(',').map(k => k.trim()).filter(Boolean)
    }

    const services: string[] = []
    $('h2, h3').each((_, el) => {
      const text = $(el).text().trim()
      if (text.length > 3 && text.length < 100) {
        services.push(text)
      }
    })
    data.services = services.slice(0, 10)

    const contactPatterns = [
      /(\+?1?\d{3}[-.\s]?\d{3}[-.\s]?\d{4})/,
      /(\+?\d{10,})/,
      /(\d{3}[-.\s]\d{3}[-.\s]\d{4})/,
    ]

    const bodyText = $('body').text()
    for (const pattern of contactPatterns) {
      const match = bodyText.match(pattern)
      if (match) {
        data.phone = match[0]
        break
      }
    }

    const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
    const emailMatch = bodyText.match(emailPattern)
    if (emailMatch) {
      data.email = emailMatch[0]
    }

    const addressPattern = /\d+\s+[\w\s]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr)[,\s]+[\w\s]+[\w\s]*/gi
    const addressMatch = bodyText.match(addressPattern)
    if (addressMatch) {
      data.address = addressMatch[0]
    }

    await delay(DELAY_MS)

    return data
  } catch (error) {
    console.error('Website scrape error:', error)
    return null
  }
}