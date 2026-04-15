import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { generateOutreachCopy } from '@/lib/ai/copy-generator'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const { leadId, context } = await request.json()
    if (!leadId) return agentError('leadId required', 'VALIDATION_ERROR')

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: { company: true },
    })
    if (!lead) return agentError('Lead not found', 'LEAD_NOT_FOUND')

    const copy = await generateOutreachCopy(leadId, context)
    return agentSuccess(copy)
  } catch {
    return agentError('Copy generation failed')
  }
}
