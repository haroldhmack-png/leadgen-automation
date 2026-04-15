import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

// POST /api/agent/reddit-posts/[id] — convert a Reddit post to a Lead + Company
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  const { id } = await params

  const post = await prisma.redditPost.findUnique({ where: { id } })
  if (!post) return agentError('Post not found', 'POST_NOT_FOUND')

  // Parse pain points from AI analysis
  let painPoints: string[] = []
  try { painPoints = post.painPoints ? JSON.parse(post.painPoints) : [] } catch { /* skip */ }

  // Create a company from the post's subreddit context
  const company = await prisma.company.create({
    data: {
      name: `r/${post.subreddit} prospect`,
      sourceType: 'reddit',
      sourceUrl: post.url,
      industry: post.verticals ? (() => { try { return JSON.parse(post.verticals!)[0] } catch { return undefined } })() : undefined,
      painPoints: post.painPoints,
      rawScrapedData: JSON.stringify({ title: post.title, selfText: post.selfText }),
    },
  })

  // Create a lead
  const lead = await prisma.lead.create({
    data: {
      companyId: company.id,
      status: 'discovered',
      pipelineStage: 'discovery',
      notes: `Source: Reddit r/${post.subreddit}\n\nPost: ${post.title}\n\nPain points: ${painPoints.join(', ')}`,
      tags: JSON.stringify(['reddit', post.subreddit]),
    },
  })

  await prisma.pipelineEvent.create({
    data: {
      leadId: lead.id,
      toStage: 'discovery',
      triggeredBy: 'agent',
      note: `Converted from Reddit post: ${post.title}`,
    },
  })

  return agentSuccess({ lead, company, postId: post.id })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  const { id } = await params

  const post = await prisma.redditPost.findUnique({
    where: { id },
    include: { comments: { take: 10, orderBy: { score: 'desc' } } },
  })
  if (!post) return agentError('Post not found', 'POST_NOT_FOUND')

  return agentSuccess(post)
}
