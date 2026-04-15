import { NextRequest, NextResponse } from 'next/server'
import { getSetting } from '@/lib/utils/get-setting'
import { callOpenRouter } from '@/lib/ai/client'

export async function POST(request: NextRequest) {
  try {
    const { campaignName } = await request.json()
    
    if (!campaignName) {
      return NextResponse.json({ error: 'Campaign name required' }, { status: 400 })
    }

    const [agencyName, agencyServices, agencyEmail] = await Promise.all([
      getSetting('agencyName'),
      getSetting('agencyServices'),
      getSetting('agencyEmail'),
    ])

    const systemPrompt = `You are an expert B2B outbound copywriter. Write a cold outreach email campaign for "${campaignName}".${agencyName ? ` The sending agency is ${agencyName}${agencyServices ? ` offering ${agencyServices}` : ''}.` : ''}

Write a compelling subject line and email body that:
- Gets attention with curiosity
- Provides value first
- Has a clear call to action
- Is under 150 words

Respond in this JSON format:
{
  "subject": "Your subject line",
  "body": "Your email body"
}`

    const userMessage = `Write outreach for campaign: ${campaignName}`

    try {
      const response = await callOpenRouter(userMessage, systemPrompt, 300)
      
      let campaign = null
      try {
        campaign = JSON.parse(response.replace(/```json|```/g, '').trim())
      } catch {
        campaign = null
      }

      return NextResponse.json({ success: true, campaign })
    } catch (aiError) {
      return NextResponse.json({ error: 'AI generation failed' }, { status: 500 })
    }
  } catch {
    return NextResponse.json({ error: 'Failed to generate campaign' }, { status: 500 })
  }
}