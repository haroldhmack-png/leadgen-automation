import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const [
    totalLeads,
    leadsByStatus,
    leadsByStage,
    companies,
    redditPosts,
    campaigns,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.groupBy({
      by: ['status'],
      _count: true,
    }),
    prisma.lead.groupBy({
      by: ['pipelineStage'],
      _count: true,
    }),
    prisma.company.count(),
    prisma.redditPost.count(),
    prisma.campaign.findMany({
      select: {
        id: true,
        name: true,
        status: true,
        emailsSent: true,
        openRate: true,
        replyRate: true,
      },
    }),
  ])

  return agentSuccess({
    leads: { total: totalLeads, byStatus: leadsByStatus, byStage: leadsByStage },
    companies: companies,
    redditPosts: redditPosts,
    campaigns: campaigns,
  })
}