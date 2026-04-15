import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params

  const company = await prisma.company.findUnique({
    where: { id },
    include: { leads: true },
  })

  if (!company) {
    return agentError('Company not found', 'NOT_FOUND')
  }

  return agentSuccess(company)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params
  const body = await request.json()

  const company = await prisma.company.update({
    where: { id },
    data: body,
  })

  if (!company) {
    return agentError('Company not found', 'NOT_FOUND')
  }

  return agentSuccess(company)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  
  const { id } = await params

  await prisma.company.delete({
    where: { id },
  })

  return agentSuccess({ deleted: true })
}