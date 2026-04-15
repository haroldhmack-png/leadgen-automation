import { callClaude } from './client'
import { prisma } from '@/lib/db'

export interface OutreachCopy {
  subject: string
  body1: string
  body2: string
  body3: string
}

const COPY_PROMPT = `You are an expert cold outreach copywriter. Generate 3 email variations for a cold outreach campaign.

Company: {company}
Industry: {industry}
Pain Points: {painPoints}
Contact Name: {firstName} {lastName}
Job Title: {jobTitle}

Generate:
1. A compelling subject line
- Keep it under 50 characters
- Create curiosity or mention a specific pain point

2. Three email body variations (150-200 words each):
- Variation 1: Problem-focused (lead with their pain point)
- Variation 2: Social proof focused (mention similar clients)
- Variation 3: Quick tip/value first (lead with useful insight)

Return as JSON:
{
  "subject": "subject line here",
  "body1": "first variation...",
  "body2": "second variation...",
  "body3": "third variation..."
}`

export async function generateOutreachCopy(leadId: string, context?: string): Promise<OutreachCopy | null> {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { company: true },
  })

  if (!lead) return null

  const painPoints = lead.company.painPoints 
    ? JSON.parse(lead.company.painPoints).join(', ') 
    : 'growing their business'

  const companyInfo = `
Company: ${lead.company.name}
Industry: ${lead.company.industry || 'N/A'}
Pain Points: ${painPoints}
Contact Name: ${lead.firstName || ''} ${lead.lastName || ''}
Job Title: ${lead.jobTitle || 'Decision Maker'}
${context ? `Additional Context: ${context}` : ''}
`

  try {
    const text = await callClaude(
      `${COPY_PROMPT}\n\nCompany Info:\n${companyInfo}`,
      undefined,
      1500,
    )

    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return null

    const copy = JSON.parse(jsonMatch[0]) as OutreachCopy

    await prisma.aiAnalysis.create({
      data: {
        type: 'outreach_copy',
        referenceId: leadId,
        referenceType: 'lead',
        prompt: companyInfo,
        response: text,
        model: process.env.AI_MODEL ?? 'minimax/minimax-2.7',
      },
    })

    return copy
  } catch (error) {
    console.error('Generate copy error:', error)
    return null
  }
}