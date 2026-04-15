import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'
import { searchSubreddit } from '@/lib/scrapers/reddit'

export const redditScrapeFunction = inngest.createFunction(
  { id: 'scrape-reddit', name: 'Scrape Reddit', triggers: [{ event: 'scrape/reddit' }] },
  async ({ event, step }) => {
    const data = event.data as { jobId: string; subreddit: string; query?: string; limit?: number; timeframe?: string }
    const { jobId } = data
    const subreddit = data.subreddit || 'b2b'
    const query = data.query || ''
    const limit = data.limit || 25
    const timeframe = data.timeframe || 'month'

    await step.run('update-job-running', async () => {
      await prisma.scrapingJob.update({
        where: { id: jobId },
        data: { status: 'running', startedAt: new Date() },
      })
    })

    const postsResult = await step.run('fetch-reddit-posts', async () => {
      return await searchSubreddit(subreddit, query, limit ?? 25, timeframe ?? 'month')
    })

    const posts = postsResult.posts || []
    const errorMsg = postsResult.error

    if (errorMsg) {
      await step.run('fail-job', async () => {
        await prisma.scrapingJob.update({
          where: { id: jobId },
          data: { status: 'failed', errorMessage: errorMsg, completedAt: new Date() },
        })
      })
      return { jobId, itemsFound: 0, error: errorMsg }
    }

    const created: number = await step.run('save-posts', async () => {
      let count = 0
      for (const post of posts) {
        await prisma.redditPost.upsert({
          where: { redditId: post.redditId },
          update: { score: post.score, numComments: post.numComments },
          create: {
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
            scrapingJobId: jobId,
          },
        })
        count++
      }
      return count
    })

    await step.run('complete-job', async () => {
      await prisma.scrapingJob.update({
        where: { id: jobId },
        data: { status: 'completed', progress: 100, itemsFound: created, completedAt: new Date() },
      })
    })

    return { jobId, itemsFound: created }
  }
)
