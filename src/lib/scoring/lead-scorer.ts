import { prisma } from '@/lib/db'

const HIGH_TICKET_INDUSTRIES = ['SaaS', 'Finance', 'Legal', 'Healthcare', 'Real Estate', 'Fintech', 'Insurtech']

export interface LeadScores {
  highTicketScore: number
  easeOfWinScore: number
  overallScore: number
}

export async function scoreLead(leadId: string): Promise<LeadScores> {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { company: true },
  })

  if (!lead) return { highTicketScore: 0, easeOfWinScore: 0, overallScore: 0 }

  let highTicketScore = 0
  let easeOfWinScore = 0

  if (lead.company.industry && HIGH_TICKET_INDUSTRIES.some(i => 
    lead.company.industry!.toLowerCase().includes(i.toLowerCase())
  )) {
    highTicketScore += 20
  }

  if (lead.company.employeeCount) {
    const employees = parseInt(lead.company.employeeCount.replace(/[^0-9]/g, ''))
    if (employees > 50) highTicketScore += 20
  }

  if (lead.linkedinUrl) {
    highTicketScore += 15
  }

  if (lead.company.website) {
    highTicketScore += 15
  }

  if (lead.company.googleRating) {
    const rating = lead.company.googleRating
    if (rating >= 3.0 && rating <= 4.2) {
      easeOfWinScore += 25
    }
  }

  if (lead.company.googleReviewCount && lead.company.googleReviewCount < 50) {
    easeOfWinScore += 20
  }

  if (lead.phone && !lead.email) {
    easeOfWinScore += 20
  }

  if (lead.company.city && lead.company.state) {
    easeOfWinScore += 15
  }

  const overallScore = Math.round(highTicketScore * 0.6 + easeOfWinScore * 0.4)

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      highTicketScore,
      easeOfWinScore,
      overallScore,
    },
  })

  return { highTicketScore, easeOfWinScore, overallScore }
}

export async function scoreMultipleLeads(leadIds: string[]): Promise<LeadScores[]> {
  const results: LeadScores[] = []
  
  for (const leadId of leadIds) {
    const scores = await scoreLead(leadId)
    results.push(scores)
  }

  return results
}