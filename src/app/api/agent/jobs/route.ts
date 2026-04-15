import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const status = searchParams.get('status')

  const where: Record<string, unknown> = {}
  if (type) where.type = type
  if (status) where.status = status

  const jobs = await prisma.scrapingJob.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { company: true },
  })

  return agentSuccess(jobs, { count: jobs.length })
}