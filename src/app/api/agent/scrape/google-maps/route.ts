import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    const { category, city, state, limit = 20 } = body

    if (!category || !city) {
      return agentError('category and city required', 'VALIDATION_ERROR')
    }

    const job = await prisma.scrapingJob.create({
      data: {
        type: 'google_maps',
        status: 'pending',
        config: JSON.stringify({ category, city, state, limit }),
      },
    })

    await inngest.send({
      name: 'scrape/google-maps',
      data: { category, city, state, limit, jobId: job.id },
    })

    return agentSuccess({ jobId: job.id })
  } catch {
    return agentError('Failed to start scrape')
  }
}