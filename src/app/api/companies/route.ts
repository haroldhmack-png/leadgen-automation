import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  const companies = await prisma.company.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
  return NextResponse.json({ success: true, data: companies, meta: { count: companies.length } })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, website, domain, industry, city, state, country, sourceType, sourceUrl } = body

    const company = await prisma.company.create({
      data: {
        name,
        website,
        domain,
        industry,
        city,
        state,
        country,
        sourceType,
        sourceUrl,
      },
    })

    return NextResponse.json({ success: true, data: company })
  } catch {
    return NextResponse.json({ error: 'Failed to create company' }, { status: 500 })
  }
}