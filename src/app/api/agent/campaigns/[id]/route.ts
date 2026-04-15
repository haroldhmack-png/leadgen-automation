import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'
import { updateCampaignStatus as instantlyUpdateStatus } from '@/lib/integrations/instantly'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params

  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: { campaignLeads: true },
  })

  if (!campaign) {
    return agentError('Campaign not found', 'NOT_FOUND')
  }

  return agentSuccess(campaign)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params
  const body = await request.json()

  const campaign = await prisma.campaign.findUnique({
    where: { id },
  })

  if (!campaign) {
    return agentError('Campaign not found', 'NOT_FOUND')
  }

  if (body.status && campaign.instantlyId) {
    await instantlyUpdateStatus(campaign.instantlyId, body.status)
  }

  const updated = await prisma.campaign.update({
    where: { id },
    data: { status: body.status },
  })

  return agentSuccess(updated)
}