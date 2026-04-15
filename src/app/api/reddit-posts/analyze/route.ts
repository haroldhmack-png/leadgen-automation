import { NextRequest, NextResponse } from 'next/server'
import { analyzeRedditPost } from '@/lib/ai/reddit-analyzer'

export async function POST(request: NextRequest) {
  try {
    const { postIds } = await request.json()
    if (!Array.isArray(postIds) || postIds.length === 0) {
      return NextResponse.json({ error: 'postIds array required' }, { status: 400 })
    }

    const results: Record<string, unknown> = {}
    for (const postId of postIds) {
      results[postId] = await analyzeRedditPost(postId)
    }

    return NextResponse.json({ success: true, data: results, meta: { count: postIds.length } })
  } catch {
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 })
  }
}
