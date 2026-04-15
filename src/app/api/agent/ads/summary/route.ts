import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const accounts = await prisma.adAccount.findMany({
    include: {
      adCampaigns: {
        include: { metrics: { orderBy: { date: 'desc' }, take: 30 } },
      },
    },
  })

  const linkedin = accounts.filter((a) => a.platform === 'linkedin')
  const google = accounts.filter((a) => a.platform === 'google')

  const totalSpend = accounts.reduce((sum, acc) => {
    return (
      sum +
      acc.adCampaigns.reduce((campaignSum, campaign) => {
        return (
          campaignSum +
          campaign.metrics.reduce((metricSum, m) => metricSum + m.spend, 0)
        )
      }, 0)
    )
  }, 0)

  const totalImpressions = accounts.reduce((sum, acc) => {
    return (
      sum +
      acc.adCampaigns.reduce((campaignSum, campaign) => {
        return (
          campaignSum +
          campaign.metrics.reduce((metricSum, m) => metricSum + m.impressions, 0)
        )
      }, 0)
    )
  }, 0)

  const totalClicks = accounts.reduce((sum, acc) => {
    return (
      sum +
      acc.adCampaigns.reduce((campaignSum, campaign) => {
        return (
          campaignSum +
          campaign.metrics.reduce((metricSum, m) => metricSum + m.clicks, 0)
        )
      }, 0)
    )
  }, 0)

  return agentSuccess({
    linkedin: { accounts: linkedin.length, campaigns: linkedin.reduce((s, a) => s + a.adCampaigns.length, 0) },
    google: { accounts: google.length, campaigns: google.reduce((s, a) => s + a.adCampaigns.length, 0) },
    totalSpend,
    totalImpressions,
    totalClicks,
  })
}