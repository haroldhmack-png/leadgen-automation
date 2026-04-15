import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { inngest } from '@/lib/inngest/client'

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const { leadIds } = await request.json()
    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return agentError('leadIds array required', 'VALIDATION_ERROR')
    }

    // Enqueue individual enrichment events for each lead
    await Promise.all(
      leadIds.map((leadId: string) =>
        inngest.send({ name: 'enrich/apollo.single', data: { leadId } })
      )
    )

    return agentSuccess({ enqueued: leadIds.length, leadIds })
  } catch {
    return agentError('Failed to enqueue enrichment')
  }
}
