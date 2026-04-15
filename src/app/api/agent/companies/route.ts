import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const { searchParams } = new URL(request.url)
  const source = searchParams.get('source')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where = source ? { sourceType: source } : {}

  const companies = await prisma.company.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
  })

  return agentSuccess(companies, { count: companies.length })
}

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    const { name, website, domain, industry, city, state, country, sourceType, sourceUrl, painPoints, services } = body

    if (!name) {
      return agentError('name required', 'VALIDATION_ERROR')
    }

    const company = await prisma.company.create({
      data: {
        name,
        website,
        domain,
        industry,
        city,
        state,
        country,
        sourceType: sourceType || 'manual',
        sourceUrl,
        painPoints: painPoints ? JSON.stringify(painPoints) : null,
        services: services ? JSON.stringify(services) : null,
      },
    })

    return agentSuccess(company)
  } catch {
    return agentError('Failed to create company')
  }
}