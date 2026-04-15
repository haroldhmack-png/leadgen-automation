import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    const { url, maxPages = 3 } = body

    if (!url) {
      return agentError('url required', 'VALIDATION_ERROR')
    }

    const job = await prisma.scrapingJob.create({
      data: {
        type: 'website_scrape',
        status: 'pending',
        config: JSON.stringify({ url, maxPages }),
      },
    })

    await inngest.send({
      name: 'scrape/website',
      data: { url, maxPages, jobId: job.id },
    })

    return agentSuccess({ jobId: job.id })
  } catch {
    return agentError('Failed to start scrape')
  }
}