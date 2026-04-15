import { NextRequest, NextResponse } from 'next/server'
import { inngest } from '@/lib/inngest/client'

export async function POST(request: NextRequest) {
  const { leadIds } = await request.json()
  if (!Array.isArray(leadIds) || leadIds.length === 0) {
    return NextResponse.json({ error: 'leadIds array required' }, { status: 400 })
  }

  let enqueued = 0
  const failed: string[] = []

  for (const leadId of leadIds) {
    try {
      await inngest.send({ name: 'enrich/apollo.single', data: { leadId } })
      enqueued++
    } catch {
      failed.push(leadId)
    }
  }

  return NextResponse.json({
    success: true,
    enqueued,
    failed: failed.length,
    // If Inngest is not running, tell the caller clearly
    inngestDown: enqueued === 0 && leadIds.length > 0,
  })
}
