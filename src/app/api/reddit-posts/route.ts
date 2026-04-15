import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// GET /api/reddit-posts?ids=id1,id2,id3  OR  ?minScore=60&limit=100
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const ids = searchParams.get('ids')
  const minScore = searchParams.get('minScore')
  const limit = parseInt(searchParams.get('limit') ?? '200')

  const where: Record<string, unknown> = {}
  if (ids) {
    where.id = { in: ids.split(',').map(s => s.trim()).filter(Boolean) }
  }
  if (minScore) {
    where.opportunityScore = { gte: parseInt(minScore) }
  }

  const posts = await prisma.redditPost.findMany({
    where,
    select: { id: true, redditId: true, title: true, subreddit: true, opportunityScore: true, painPoints: true },
    orderBy: { opportunityScore: 'desc' },
    take: limit,
  })

  return NextResponse.json({ success: true, data: posts, meta: { count: posts.length } })
}
