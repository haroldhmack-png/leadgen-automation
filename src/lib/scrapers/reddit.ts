import { Browser, BrowserContext, Page } from 'playwright'
import { chromium } from 'playwright-extra'
import StealthPlugin from 'puppeteer-extra-plugin-stealth'

chromium.use(StealthPlugin())

export interface RedditPost {
  redditId: string
  subreddit: string
  title: string
  selfText?: string
  url: string
  author?: string
  score: number
  numComments: number
  createdUtc: Date
  flair?: string
}

const INVALID_SUBDOMAINS = ['new', 'all', 'popular', 'mod', 'friends', 'front', 'rising', 'controversial', 'top', 'gilded', 'wiki', 'matches']

function isValidSubreddit(subreddit: string): boolean {
  const s = subreddit.toLowerCase().trim()
  if (!s || s.length === 0) return false
  if (INVALID_SUBDOMAINS.includes(s)) return false
  if (!/^[a-zA-Z0-9_]{3,21}$/.test(s)) return false
  return true
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function randomDelay(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

async function searchSubredditPlaywright(
  subreddit: string,
  query: string,
  limit = 25,
  timeframe = 'month'
): Promise<{ posts: RedditPost[]; error?: string }> {
  if (!isValidSubreddit(subreddit)) {
    return { posts: [], error: `Invalid subreddit: "${subreddit}". Use real subreddit names like "smallbusiness", "entrepreneur", "marketing".` }
  }

  const timeMap: Record<string, string> = {
    hour: 'hour',
    day: 'day',
    week: 'week',
    month: 'month',
    year: 'year',
  }
  const t = timeMap[timeframe] || 'month'

  let browser: Browser | null = null

  try {
    const isDev = process.env.NODE_ENV === 'development'
    
    browser = await chromium.launch({
      headless: false,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--window-size=1920,1080',
      ],
      slowMo: isDev ? 300 : 100,
    })

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      viewport: { width: 1920, height: 1080 },
      locale: 'en-US',
      timezoneId: 'America/New_York',
    })

    const page = await context.newPage()

    await page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('Browser console error:', msg.text())
      }
    })

    const searchUrl = `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/search/?q=${encodeURIComponent(query)}&sort=relevance&t=${t}`
    console.log('Stealth Playwright: Opening', searchUrl)

    await sleep(randomDelay(2000, 4000))

    const response = await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch((e: Error) => {
      console.log('Stealth Playwright: Navigation error:', e.message)
      return null
    })

    if (!response) {
      await browser.close()
      return { posts: [], error: 'Failed to load Reddit page. Check your internet connection.' }
    }

    console.log('Stealth Playwright: Page loaded, status:', response.status())

    await page.waitForTimeout(5000)

    const content = await page.content()
    const url = page.url()
    console.log('Stealth Playwright: Current URL:', url)

    if (
      url.includes('captcha') || url.includes('blocked') ||
      url.includes('verify') || url.includes('js_challenge') ||
      url.includes('challenge') ||
      content.includes('captcha') || content.includes('blocked') ||
      content.includes('verify you are human') ||
      content.includes('cf-challenge') || content.includes('Cloudflare')
    ) {
      console.log('Stealth Playwright: Reddit showing CAPTCHA/challenge page')
      await browser.close()
      return { posts: [], error: 'Reddit is showing a challenge page. Your IP may still be blocked. Try using a VPN to get a new IP address.' }
    }

    if (url.includes('404') || url.includes('Not Found') || content.includes('404') || content.includes('Not Found')) {
      console.log('Stealth Playwright: Subreddit not found')
      await browser.close()
      return { posts: [], error: `Subreddit r/${subreddit} not found. Check the spelling and try again.` }
    }

    const posts: RedditPost[] = []

    const titles = await page.evaluate(() => {
      const results: Array<{id: string, title: string, author: string, score: number, comments: number, permalink: string, subreddit: string, selftext: string}> = []
      
      const selectors = [
        '[data-testid="post-container"]',
        'shreddit-post',
        '.Post',
        '[data-testid="post-preview"]',
        'article'
      ]
      
      for (const sel of selectors) {
        document.querySelectorAll(sel).forEach((el: Element) => {
          try {
            const titleEl = el.querySelector('[data-testid="post-title"], h3, a[href*="/comments/"]')
            const authorEl = el.querySelector('[data-testid="post-author"], [data-testid="subreddit-name"], [slot="author"]')
            const scoreEl = el.querySelector('[data-testid="post-score"], [data-testid="vote-count"], [slot="score"]')
            const commentsEl = el.querySelector('[data-testid="post-comment-count"]')
            const linkEl = el.querySelector('a[href*="/comments/"]') as HTMLAnchorElement
            const permalink = linkEl?.href || ''
            
            if (titleEl && permalink) {
              const idMatch = permalink.match(/\/comments\/([a-zA-Z0-9]+)/)
              results.push({
                id: idMatch ? idMatch[1] : Math.random().toString(36).substring(7),
                title: titleEl.textContent?.trim() || '',
                author: authorEl?.textContent?.trim() || '[deleted]',
                score: parseInt(scoreEl?.textContent?.replace(/,/g, '') || '0'),
                comments: parseInt(commentsEl?.textContent?.replace(/,/g, '') || '0'),
                permalink: permalink,
                subreddit: '',
                selftext: '',
              })
            }
          } catch (e) { /* ignore */ }
        })
        if (results.length > 0) break
      }
      return results
    })

    console.log('Stealth Playwright: Found', titles.length, 'posts from DOM')

    for (const t of titles) {
      if (t.title) {
        posts.push({
          redditId: t.id,
          subreddit: subreddit,
          title: t.title.substring(0, 500),
          selfText: t.selftext || undefined,
          url: t.permalink.startsWith('http') ? t.permalink : `https://www.reddit.com${t.permalink}`,
          author: t.author,
          score: t.score,
          numComments: t.comments,
          createdUtc: new Date(),
          flair: undefined,
        })
      }
      if (posts.length >= limit) break
    }

    await browser.close()

    if (posts.length > 0) {
      console.log('Stealth Playwright: Successfully extracted', posts.length, 'posts')
      return { posts }
    }

    return { posts: [], error: 'No posts found. Reddit may be blocking your IP. Try using a VPN to get a new IP address.' }

  } catch (err) {
    console.error('Stealth Playwright fatal error:', err instanceof Error ? err.message : String(err))
    if (browser) await browser.close()
    return { posts: [], error: 'Failed to scrape Reddit: ' + (err instanceof Error ? err.message : 'Unknown error') }
  }
}

export async function searchSubreddit(
  subreddit: string,
  query: string,
  limit = 25,
  timeframe = 'month'
): Promise<{ posts: RedditPost[]; error?: string }> {
  return searchSubredditPlaywright(subreddit, query, limit, timeframe)
}

export async function getPostComments(postUrl: string, limit = 10): Promise<{ author: string; body: string; score: number; depth: number }[]> {
  let browser: Browser | null = null
  
  try {
    browser = await chromium.launch({
      headless: false,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--window-size=1920,1080',
      ],
      slowMo: 200,
    })
    
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    })
    
    const page = await context.newPage()
    
    await page.goto(`${postUrl}.json`, { waitUntil: 'domcontentloaded', timeout: 15000 })
    
    const content = await page.content()
    const jsonMatch = content.match(/\[[\s\S]*\]/)
    
    if (!jsonMatch) return []
    
    const commentsData = JSON.parse(jsonMatch[0])
    const commentList = commentsData[1]?.data?.children || []
    
    const comments: { author: string; body: string; score: number; depth: number }[] = []
    
    for (const child of commentList) {
      const d = child.data
      if (!d?.body) continue
      
      comments.push({
        author: d.author,
        body: d.body,
        score: d.score,
        depth: d.depth || 0,
      })
      
      if (comments.length >= limit) break
    }
    
    await browser.close()
    return comments
    
  } catch (error) {
    console.error('Get comments error:', error)
    if (browser) await browser.close()
    return []
  }
}

export async function getMultipleSubreddits(subreddits: string[], query: string, limit = 25): Promise<RedditPost[]> {
  const allPosts: RedditPost[] = []
  
  for (const subreddit of subreddits) {
    const result = await searchSubreddit(subreddit, query, Math.ceil(limit / subreddits.length))
    if (result.posts) {
      allPosts.push(...result.posts)
    }
    await sleep(randomDelay(3000, 5000))
  }

  return allPosts.sort((a, b) => b.score - a.score).slice(0, limit)
}