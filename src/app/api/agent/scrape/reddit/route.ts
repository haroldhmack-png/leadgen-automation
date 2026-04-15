import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    const { subreddit, query, limit = 25, timeframe = 'month' } = body

    if (!subreddit || !query) {
      return agentError('subreddit and query required', 'VALIDATION_ERROR')
    }

    const job = await prisma.scrapingJob.create({
      data: {
        type: 'reddit_search',
        status: 'pending',
        config: JSON.stringify({ subreddit, query, limit, timeframe }),
      },
    })

    await inngest.send({
      name: 'scrape/reddit',
      data: { subreddit, query, limit, timeframe, jobId: job.id },
    })

    return agentSuccess({ jobId: job.id })
  } catch {
    return agentError('Failed to start scrape')
  }
}