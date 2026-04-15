import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'
import { addLeadToCampaign } from '@/lib/integrations/instantly'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params

  const campaign = await prisma.campaign.findUnique({
    where: { id },
  })

  if (!campaign) {
    return agentError('Campaign not found', 'NOT_FOUND')
  }

  try {
    const body = await request.json()
    const { leadIds, personalization } = body

    if (!leadIds || !Array.isArray(leadIds)) {
      return agentError('leadIds array required', 'VALIDATION_ERROR')
    }

    const leads = await prisma.lead.findMany({
      where: { id: { in: leadIds } },
      include: { company: true },
    })

    let added = 0

    for (const lead of leads) {
      if (!lead.email) continue

      const instantlyLead = campaign.instantlyId
        ? await addLeadToCampaign(campaign.instantlyId, {
            email: lead.email,
            first_name: lead.firstName || undefined,
            last_name: lead.lastName || undefined,
            company_name: lead.company.name,
            personalization,
          })
        : null

      await prisma.campaignLead.create({
        data: {
          campaignId: id,
          leadId: lead.id,
          instantlyLeadId: instantlyLead?.id,
          status: 'pending',
        },
      })

      added++
    }

    await prisma.campaign.update({
      where: { id },
      data: { totalLeads: { increment: added } },
    })

    return agentSuccess({ added })
  } catch {
    return agentError('Failed to add leads')
  }
}