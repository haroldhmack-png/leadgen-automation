import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'
import { analyzeRedditPost } from '@/lib/ai/reddit-analyzer'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const { searchParams } = new URL(request.url)
  const subreddit = searchParams.get('subreddit')
  const minScore = searchParams.get('minScore')
  const minOpportunityScore = searchParams.get('minOpportunityScore')
  const analyzed = searchParams.get('analyzed')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (subreddit) where.subreddit = subreddit
  if (minScore) where.score = { gte: parseInt(minScore) }
  if (minOpportunityScore) where.opportunityScore = { gte: parseInt(minOpportunityScore) }
  if (analyzed === 'true') where.aiAnalysis = { not: null }

  const posts = await prisma.redditPost.findMany({
    where,
    orderBy: { score: 'desc' },
    take: limit,
  })

  return agentSuccess(posts, { count: posts.length })
}

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    const { postIds } = body

    if (!postIds || !Array.isArray(postIds)) {
      return agentError('postIds array required', 'VALIDATION_ERROR')
    }

    const results: Record<string, unknown> = {}
    for (const postId of postIds) {
      const analysis = await analyzeRedditPost(postId)
      results[postId] = analysis
    }

    return agentSuccess(results)
  } catch {
    return agentError('Failed to analyze posts')
  }
}