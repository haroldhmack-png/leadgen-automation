import { serve } from 'inngest/next'
import { inngest } from '@/lib/inngest/client'
import { redditScrapeFunction } from '@/lib/inngest/functions/reddit-scrape'
import { websiteScrapeFunction } from '@/lib/inngest/functions/website-scrape'
import { googleMapsScrapeFunction } from '@/lib/inngest/functions/google-maps-scrape'
import { apolloEnrichFunction } from '@/lib/inngest/functions/apollo-enrich'
import { adsSyncFunction } from '@/lib/inngest/functions/ads-sync'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    redditScrapeFunction,
    websiteScrapeFunction,
    googleMapsScrapeFunction,
    apolloEnrichFunction,
    adsSyncFunction,
  ],
})
