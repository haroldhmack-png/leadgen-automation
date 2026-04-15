import { NextRequest, NextResponse } from 'next/server'
import { scrapeGoogleMaps } from '@/lib/scrapers/google-maps'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { category, city, state, limit = 20 } = body

    if (!category || !city) {
      return NextResponse.json({ error: 'category and city are required' }, { status: 400 })
    }

    const job = await prisma.scrapingJob.create({
      data: {
        type: 'google_maps',
        status: 'running',
        config: JSON.stringify({ category, city, state, limit }),
        startedAt: new Date(),
      },
    })

    const location = state ? `${city}, ${state}` : city
    const places = await scrapeGoogleMaps(category, location, limit)

    const companies = []
    for (const place of places) {
      if (!place.name) continue
      let domain: string | undefined
      if (place.website) {
        try { domain = new URL(place.website).hostname.replace('www.', '') } catch { /* skip */ }
      }

      try {
        const company = await prisma.company.create({
          data: {
            name: place.name,
            website: place.website,
            domain,
            city: place.address?.split(',')[0]?.trim() ?? city,
            state: state ?? undefined,
            googleMapsId: place.placeId,
            googleRating: place.rating,
            googleReviewCount: place.reviewCount,
            sourceType: 'google_maps',
            rawScrapedData: JSON.stringify(place),
          },
        })
        companies.push(company)
      } catch {
        // skip duplicates (domain or placeId already exists)
      }
    }

    await prisma.scrapingJob.update({
      where: { id: job.id },
      data: {
        status: 'completed',
        progress: 100,
        itemsFound: companies.length,
        completedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      jobId: job.id,
      places,
      savedCount: companies.length,
    })
  } catch (error) {
    console.error('Google Maps scrape error:', error)
    return NextResponse.json({ error: 'Failed to scrape Google Maps' }, { status: 500 })
  }
}
