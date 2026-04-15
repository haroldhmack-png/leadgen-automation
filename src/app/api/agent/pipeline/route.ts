import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const stages = ['discovery', 'enriched', 'outreach', 'engaged', 'converted', 'lost']

  const pipeline: Record<string, unknown> = {}

  for (const stage of stages) {
    const leads = await prisma.lead.findMany({
      where: { pipelineStage: stage },
      include: { company: true },
      orderBy: { updatedAt: 'desc' },
    })
    pipeline[stage] = leads
  }

  return agentSuccess(pipeline)
}