import { NextRequest, NextResponse } from 'next/server'
import { scrapeWebsite } from '@/lib/scrapers/website'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url } = body

    if (!url) {
      return NextResponse.json({ error: 'url is required' }, { status: 400 })
    }

    let parsedUrl: URL
    try {
      parsedUrl = new URL(url)
    } catch {
      return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 })
    }

    const job = await prisma.scrapingJob.create({
      data: {
        type: 'website_scrape',
        status: 'running',
        config: JSON.stringify({ url }),
        startedAt: new Date(),
      },
    })

    const data = await scrapeWebsite(url)
    let company = null

    if (data) {
      const domain = parsedUrl.hostname.replace('www.', '')
      try {
        company = await prisma.company.upsert({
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
      } catch {
        // company with that domain already exists without domain set, try without unique check
        company = await prisma.company.create({
          data: {
            name: data.title || domain,
            website: url,
            description: data.description,
            sourceType: 'website',
            sourceUrl: url,
          },
        }).catch(() => null)
      }
    }

    await prisma.scrapingJob.update({
      where: { id: job.id },
      data: {
        status: data ? 'completed' : 'failed',
        progress: 100,
        itemsFound: data ? 1 : 0,
        completedAt: new Date(),
        errorMessage: data ? null : 'No data extracted',
      },
    })

    return NextResponse.json({
      success: !!data,
      jobId: job.id,
      data,
      companyId: company?.id ?? null,
    })
  } catch (error) {
    console.error('Website scrape error:', error)
    return NextResponse.json({ error: 'Failed to scrape website' }, { status: 500 })
  }
}
