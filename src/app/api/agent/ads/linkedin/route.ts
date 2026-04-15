import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const { searchParams } = new URL(request.url)
  const days = parseInt(searchParams.get('days') ?? '30')

  const accounts = await prisma.adAccount.findMany({
    where: { platform: 'linkedin' },
    include: {
      adCampaigns: {
        include: {
          metrics: {
            where: { date: { gte: new Date(Date.now() - days * 86400000) } },
            orderBy: { date: 'desc' },
          },
        },
      },
    },
  })

  const summary = accounts.map(acc => ({
    accountId: acc.accountId,
    accountName: acc.accountName,
    isConnected: acc.isConnected,
    campaigns: acc.adCampaigns.map(c => ({
      id: c.id,
      name: c.name,
      status: c.status,
      spend: c.metrics.reduce((s, m) => s + m.spend, 0),
      impressions: c.metrics.reduce((s, m) => s + m.impressions, 0),
      clicks: c.metrics.reduce((s, m) => s + m.clicks, 0),
      conversions: c.metrics.reduce((s, m) => s + m.conversions, 0),
    })),
  }))

  return agentSuccess(summary, { count: accounts.length })
}
