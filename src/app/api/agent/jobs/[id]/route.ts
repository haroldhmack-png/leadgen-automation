import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  const { id } = await params

  const job = await prisma.scrapingJob.findUnique({ where: { id } })
  if (!job) return agentError('Job not found', 'JOB_NOT_FOUND')

  return agentSuccess(job)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!validateAgentKey(request)) return agentUnauthorized()
  const { id } = await params

  const job = await prisma.scrapingJob.findUnique({ where: { id } })
  if (!job) return agentError('Job not found', 'JOB_NOT_FOUND')
  if (job.status === 'completed' || job.status === 'failed') {
    return agentError('Cannot cancel a finished job', 'JOB_ALREADY_DONE')
  }

  await prisma.scrapingJob.update({
    where: { id },
    data: { status: 'cancelled', completedAt: new Date() },
  })

  return agentSuccess({ cancelled: true })
}
