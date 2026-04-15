import { NextRequest, NextResponse } from 'next/server'
import { inngest } from '@/lib/inngest/client'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  await inngest.send({
    name: 'enrich/apollo.single',
    data: { leadId: id },
  })

  return NextResponse.json({ success: true, enqueued: true })
}
