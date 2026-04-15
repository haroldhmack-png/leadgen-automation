import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    const { leadIds, stage } = body

    if (!leadIds || !Array.isArray(leadIds) || !stage) {
      return agentError('leadIds array and stage required', 'VALIDATION_ERROR')
    }

    const validStages = ['discovery', 'enriched', 'outreach', 'engaged', 'converted', 'lost']
    if (!validStages.includes(stage)) {
      return agentError('Invalid stage', 'VALIDATION_ERROR')
    }

    const leads = await prisma.lead.findMany({
      where: { id: { in: leadIds } },
    })

    for (const lead of leads) {
      await prisma.lead.update({
        where: { id: lead.id },
        data: { pipelineStage: stage },
      })

      await prisma.pipelineEvent.create({
        data: {
          leadId: lead.id,
          fromStage: lead.pipelineStage,
          toStage: stage,
          triggeredBy: 'agent',
        },
      })
    }

    return agentSuccess({ updated: leadIds.length })
  } catch {
    return agentError('Failed to update leads')
  }
}