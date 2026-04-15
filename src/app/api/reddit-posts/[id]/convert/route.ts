import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const post = await prisma.redditPost.findUnique({ where: { id } })
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 })

  try {
    // Upsert the company from the post
    const domain = `reddit-${post.redditId}`
    const company = await prisma.company.upsert({
      where: { domain },
      update: {},
      create: {
        name: post.author ? `${post.author}'s Company` : 'Unknown Company (Reddit)',
        domain,
        sourceType: 'reddit',
        sourceUrl: post.url,
        description: post.selfText?.slice(0, 500) ?? undefined,
        painPoints: post.painPoints ?? undefined,
        rawScrapedData: JSON.stringify({ redditId: post.redditId, title: post.title, subreddit: post.subreddit }),
      },
    })

    // Check if a lead already exists for this post
    const existingLead = await prisma.lead.findFirst({
      where: { companyId: company.id },
    })
    if (existingLead) {
      return NextResponse.json({ success: true, data: existingLead, alreadyExists: true })
    }

    const lead = await prisma.lead.create({
      data: {
        companyId: company.id,
        status: 'discovered',
        pipelineStage: 'discovery',
        notes: `Converted from Reddit post: ${post.title}\nr/${post.subreddit} · Score: ${post.score}`,
      },
    })

    await prisma.pipelineEvent.create({
      data: {
        leadId: lead.id,
        toStage: 'discovery',
        triggeredBy: 'reddit_convert',
        note: `Converted from r/${post.subreddit}: "${post.title}"`,
      },
    })

    return NextResponse.json({ success: true, data: lead })
  } catch (err) {
    console.error('Convert Reddit post error:', err)
    return NextResponse.json({ error: 'Failed to convert post' }, { status: 500 })
  }
}
