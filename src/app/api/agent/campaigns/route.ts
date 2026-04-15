import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'
import { getCampaigns, createCampaign as instantlyCreateCampaign, getCampaignStats, updateCampaignStatus } from '@/lib/integrations/instantly'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { campaignLeads: { include: { lead: true } } },
  })

  return agentSuccess(campaigns, { count: campaigns.length })
}

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    const { name, subject, fromName, fromEmail } = body

    if (!name) {
      return agentError('name required', 'VALIDATION_ERROR')
    }

    const instantlyCampaign = await instantlyCreateCampaign({
      name,
      subject,
      from_name: fromName,
      from_email: fromEmail,
    })

    const campaign = await prisma.campaign.create({
      data: {
        name,
        subject,
        fromName,
        fromEmail,
        instantlyId: instantlyCampaign?.id,
        status: 'draft',
      },
    })

    return agentSuccess(campaign)
  } catch {
    return agentError('Failed to create campaign')
  }
}

export async function PUT(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const instantlyCampaigns = await getCampaigns()

    for (const ic of instantlyCampaigns) {
      await prisma.campaign.upsert({
        where: { instantlyId: ic.id },
        create: {
          instantlyId: ic.id,
          name: ic.name,
          status: ic.status,
        },
        update: {
          name: ic.name,
          status: ic.status,
        },
      })
    }

    return agentSuccess({ synced: instantlyCampaigns.length })
  } catch {
    return agentError('Failed to sync campaigns')
  }
}