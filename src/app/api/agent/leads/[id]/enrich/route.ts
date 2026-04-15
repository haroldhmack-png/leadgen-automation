import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { inngest } from '@/lib/inngest/client'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params

  await inngest.send({
    name: 'enrich/apollo.single',
    data: { leadId: id },
  })

  return agentSuccess({ enqueued: true })
}