import { NextRequest, NextResponse } from 'next/server'
import { generateOutreachCopy } from '@/lib/ai/copy-generator'

export async function POST(request: NextRequest) {
  try {
    const { leadId, context } = await request.json()
    if (!leadId) return NextResponse.json({ error: 'leadId required' }, { status: 400 })

    const copy = await generateOutreachCopy(leadId, context)
    if (!copy) return NextResponse.json({ error: 'Lead not found or copy generation failed' }, { status: 404 })

    return NextResponse.json({ success: true, data: copy })
  } catch {
    return NextResponse.json({ error: 'Copy generation failed' }, { status: 500 })
  }
}
