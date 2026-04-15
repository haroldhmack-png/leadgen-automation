import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params
  const body = await request.json()

  const updateData: Record<string, unknown> = {}
  if (body.status) updateData.status = body.status
  if (body.pipelineStage) updateData.pipelineStage = body.pipelineStage
  if (body.notes !== undefined) updateData.notes = body.notes
  if (body.tags) updateData.tags = JSON.stringify(body.tags)

  const lead = await prisma.lead.update({
    where: { id },
    data: updateData,
  })

  if (!lead) {
    return agentError('Lead not found', 'NOT_FOUND')
  }

  if (body.pipelineStage) {
    await prisma.pipelineEvent.create({
      data: {
        leadId: id,
        fromStage: lead.pipelineStage,
        toStage: body.pipelineStage,
        triggeredBy: 'agent',
        note: body.note,
      },
    })
  }

  return agentSuccess(lead)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params

  await prisma.lead.delete({
    where: { id },
  })

  return agentSuccess({ deleted: true })
}