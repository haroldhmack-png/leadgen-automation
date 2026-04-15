import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const pipelineStage = searchParams.get('pipelineStage')
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _source = searchParams.get('source')
  const minScore = searchParams.get('minScore')
  const limit = parseInt(searchParams.get('limit') || '50')
  const offset = parseInt(searchParams.get('offset') || '0')

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (pipelineStage) where.pipelineStage = pipelineStage
  if (minScore) where.overallScore = { gte: parseInt(minScore) }

  const leads = await prisma.lead.findMany({
    where,
    include: { company: true },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
  })

  return agentSuccess(leads, { count: leads.length })
}

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    const { firstName, lastName, email, phone, jobTitle, companyId, notes, tags } = body

    if (!companyId) {
      return agentError('Company ID required', 'VALIDATION_ERROR')
    }

    const lead = await prisma.lead.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        jobTitle,
        companyId,
        notes,
        tags: tags ? JSON.stringify(tags) : null,
      },
    })

    return agentSuccess(lead)
  } catch {
    return agentError('Failed to create lead')
  }
}