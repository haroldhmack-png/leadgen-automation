import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'
import { scrapeWebsite } from '@/lib/scrapers/website'

export const websiteScrapeFunction = inngest.createFunction(
  { id: 'scrape-website', name: 'Scrape Website', triggers: [{ event: 'scrape/website' }] },
  async ({ event, step }) => {
    const eventData = event.data as { jobId: string; url: string }
    const { jobId, url } = eventData

    await step.run('update-running', async () => {
      await prisma.scrapingJob.update({
        where: { id: jobId },
        data: { status: 'running', startedAt: new Date() },
      })
    })

    const data = await step.run('scrape', async () => {
      return await scrapeWebsite(url)
    })

    await step.run('save-company', async () => {
      if (!data) return
      let domain = ''
      try { domain = new URL(url).hostname.replace('www.', '') } catch { domain = url }

      await prisma.company.upsert({
        where: { domain },
        update: {
          description: data.description,
          painPoints: JSON.stringify(data.keywords ?? []),
          services: JSON.stringify(data.services ?? []),
          rawScrapedData: JSON.stringify(data),
        },
        create: {
          name: data.title || domain,
          website: url,
          domain,
          description: data.description,
          painPoints: JSON.stringify(data.keywords ?? []),
          services: JSON.stringify(data.services ?? []),
          sourceType: 'website',
          sourceUrl: url,
          rawScrapedData: JSON.stringify(data),
        },
      })
    })

    await step.run('complete-job', async () => {
      await prisma.scrapingJob.update({
        where: { id: jobId },
        data: { status: 'completed', progress: 100, itemsFound: data ? 1 : 0, completedAt: new Date() },
      })
    })

    return { jobId, found: !!data }
  }
)
