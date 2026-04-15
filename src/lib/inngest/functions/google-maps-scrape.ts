import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'
import { scrapeGoogleMaps } from '@/lib/scrapers/google-maps'

export const googleMapsScrapeFunction = inngest.createFunction(
  { id: 'scrape-google-maps', name: 'Scrape Google Maps', triggers: [{ event: 'scrape/google-maps' }] },
  async ({ event, step }) => {
    const eventData = event.data as { jobId: string; category: string; city: string; state?: string; limit?: number }
    const { jobId, category, city, state, limit } = eventData

    await step.run('update-running', async () => {
      await prisma.scrapingJob.update({
        where: { id: jobId },
        data: { status: 'running', startedAt: new Date() },
      })
    })

    const places = await step.run('scrape', async () => {
      const location = state ? `${city}, ${state}` : city
      return await scrapeGoogleMaps(category, location, limit ?? 20)
    })

    const created: number = await step.run('save-companies', async () => {
      let count = 0
      for (const place of places) {
        if (!place.name) continue
        let domain: string | undefined
        if (place.website) {
          try { domain = new URL(place.website).hostname.replace('www.', '') } catch { /* skip */ }
        }

        try {
          await prisma.company.create({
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
          count++
        } catch {
          // skip on unique constraint violations (duplicate domain/placeId)
        }
      }
      return count
    })

    await step.run('complete-job', async () => {
      await prisma.scrapingJob.update({
        where: { id: jobId },
        data: { status: 'completed', progress: 100, itemsFound: created, completedAt: new Date() },
      })
    })

    return { jobId, itemsFound: created }
  }
)
