import axios from 'axios'
import * as cheerio from 'cheerio'

export interface GoogleMapsPlace {
  name: string
  address?: string
  phone?: string
  rating?: number
  reviewCount?: number
  website?: string
  placeId?: string
  category?: string
}

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LeadGenBot/1.0'

export async function scrapeGoogleMaps(
  query: string,
  location: string,
  limit = 20
): Promise<GoogleMapsPlace[]> {
  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query + ' ' + location)}&tbm=lcl`

  try {
    const response = await axios.get(searchUrl, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
    })

    const $ = cheerio.load(response.data)
    const places: GoogleMapsPlace[] = []

    $('div[data-cid]').each((_, el) => {
      const cid = $(el).attr('data-cid')
      const name = $(el).find('span[class*="title"]').first().text().trim()
      
      if (!name || name.length < 2) return

      const ratingText = $(el).find('span[class*="rating"]').first().text()
      const rating = ratingText ? parseFloat(ratingText) : undefined
      
      const reviewsText = $(el).find('span[class*="reviews"]').first().text()
      const reviewMatch = reviewsText?.match(/(\d+)\s+review/)
      const reviewCount = reviewMatch ? parseInt(reviewMatch[1]) : undefined

      const address = $(el).find('span[class*="address"]').first().text().trim()
      const phone = $(el).find('span[class*="phone"]').first().text().trim()
      
      const websiteEl = $(el).find('a[href*="/url?"]').first()
      const website = websiteEl.attr('href')?.match(/url=([^&]+)/)?.[1]

      places.push({
        name,
        address,
        phone,
        rating,
        reviewCount,
        website,
        placeId: cid,
        category: query,
      })

      if (places.length >= limit) return false
    })

    return places
  } catch (error) {
    console.error('Google Maps scrape error:', error)
    return []
  }
}

export async function getPlaceDetails(placeId: string): Promise<GoogleMapsPlace | null> {
  return null
}