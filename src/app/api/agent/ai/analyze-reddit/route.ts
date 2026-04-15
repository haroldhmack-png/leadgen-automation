import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { analyzeRedditPost } from '@/lib/ai/reddit-analyzer'

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const { postIds } = await request.json()
    if (!Array.isArray(postIds) || postIds.length === 0) {
      return agentError('postIds array required', 'VALIDATION_ERROR')
    }

    const results: Record<string, unknown> = {}
    for (const postId of postIds) {
      results[postId] = await analyzeRedditPost(postId)
    }

    return agentSuccess(results, { count: postIds.length })
  } catch {
    return agentError('AI analysis failed')
  }
}
