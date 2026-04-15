import { callClaude } from './client'
import { prisma } from '@/lib/db'

export interface RedditAnalysis {
  painPoints: string[]
  verticals: string[]
  opportunityScore: number
  recommendedServices: string[]
  summary: string
}

const ANALYSIS_PROMPT = `You are an expert at analyzing Reddit posts to identify business opportunities. 
Analyze the following Reddit post and extract:
1. Pain points mentioned (what problems is the author facing?)
2. Industry verticals this could apply to
3. Opportunity score (0-100 based on how actionable/scalable the opportunity is)
4. Recommended services that could help
5. Brief summary of the opportunity

Return your analysis as JSON with this exact structure:
{
  "painPoints": ["pain point 1", "pain point 2"],
  "verticals": ["vertical 1", "vertical 2"],
  "opportunityScore": 75,
  "recommendedServices": ["service 1", "service 2"],
  "summary": "2-3 sentence summary"
}`

export async function analyzeRedditPost(postId: string): Promise<RedditAnalysis | null> {
  const post = await prisma.redditPost.findUnique({ where: { id: postId } })
  if (!post) return null

  const content = `Post Title: ${post.title}
Post Content: ${post.selfText || 'N/A'}
Subreddit: ${post.subreddit}
Score: ${post.score}
Comments: ${post.numComments}`

  try {
    const text = await callClaude(`${ANALYSIS_PROMPT}\n\n${content}`)

    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return null

    const analysis = JSON.parse(jsonMatch[0]) as RedditAnalysis

    await prisma.redditPost.update({
      where: { id: postId },
      data: {
        painPoints: JSON.stringify(analysis.painPoints),
        verticals: JSON.stringify(analysis.verticals),
        opportunityScore: analysis.opportunityScore,
        aiAnalysis: text,
      },
    })

    await prisma.aiAnalysis.create({
      data: {
        type: 'reddit_pain_point',
        referenceId: postId,
        referenceType: 'reddit_post',
        prompt: content,
        response: text,
        model: process.env.AI_MODEL ?? 'minimax/minimax-2.7',
      },
    })

    return analysis
  } catch (error) {
    console.error('Analyze Reddit post error:', error)
    return null
  }
}

export async function analyzeMultipleRedditPosts(postIds: string[]): Promise<Map<string, RedditAnalysis>> {
  const results = new Map<string, RedditAnalysis>()
  
  for (const postId of postIds) {
    const analysis = await analyzeRedditPost(postId)
    if (analysis) {
      results.set(postId, analysis)
    }
  }

  return results
}