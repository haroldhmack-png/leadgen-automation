import { NextRequest, NextResponse } from 'next/server'
import { searchSubreddit } from '@/lib/scrapers/reddit'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { subreddit, query, limit = 25, timeframe = 'month' } = body

    if (!subreddit || !query) {
      return NextResponse.json({ success: false, error: 'subreddit and query required' }, { status: 400 })
    }

    const job = await prisma.scrapingJob.create({
      data: {
        type: 'reddit_search',
        status: 'running',
        config: JSON.stringify({ subreddit, query, limit, timeframe }),
        startedAt: new Date(),
      },
    })

    const result = await searchSubreddit(subreddit, query, limit, timeframe)
    
    if (result.error) {
      await prisma.scrapingJob.update({
        where: { id: job.id },
        data: { status: 'failed', errorMessage: result.error, completedAt: new Date() },
      })
      return NextResponse.json({ success: false, error: result.error }, { status: 200 })
    }

    const posts = result.posts
    
    if (posts.length === 0) {
      await prisma.scrapingJob.update({
        where: { id: job.id },
        data: { status: 'failed', errorMessage: 'No posts found', completedAt: new Date() },
      })
      return NextResponse.json({ success: false, error: 'No posts found. Try different keywords or a different subreddit.' }, { status: 200 })
    }

    let created = 0

    for (const post of posts) {
      const existing = await prisma.redditPost.findUnique({ where: { redditId: post.redditId } })
      if (!existing) {
        await prisma.redditPost.create({
          data: {
            redditId: post.redditId,
            subreddit: post.subreddit,
            title: post.title,
            selfText: post.selfText,
            url: post.url,
            author: post.author,
            score: post.score,
            numComments: post.numComments,
            createdUtc: post.createdUtc,
            flair: post.flair,
            scrapingJobId: job.id,
          },
        })
        created++
      }
    }

    await prisma.scrapingJob.update({
      where: { id: job.id },
      data: { status: 'completed', progress: 100, itemsFound: created, completedAt: new Date() },
    })

    return NextResponse.json({ success: true, jobId: job.id, itemsFound: created })
  } catch (error) {
    console.error('Reddit scrape error:', error)
    return NextResponse.json({ success: false, error: 'Failed to scrape Reddit' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const jobId = searchParams.get('jobId')
  const limit = parseInt(searchParams.get('limit') ?? '50')

  const where = jobId ? { scrapingJobId: jobId } : {}

  const posts = await prisma.redditPost.findMany({
    where,
    orderBy: { score: 'desc' },
    take: limit,
  })

  return NextResponse.json({ data: posts })
}
