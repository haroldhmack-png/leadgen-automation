import { prisma } from '@/lib/db'
import { LeadsClient } from '@/components/leads/LeadsClient'

async function getLeads() {
  return await prisma.lead.findMany({
    include: { company: true },
    orderBy: { createdAt: 'desc' },
    take: 50
  })
}

async function getLeadStats() {
  const [total, discovered, qualified, enriched] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.count({ where: { status: 'discovered' } }),
    prisma.lead.count({ where: { status: 'qualified' } }),
    prisma.lead.count({ where: { apolloEnriched: true } }),
  ])
  return { total, discovered, qualified, enriched }
}

export default async function LeadsPage() {
  const [leads, stats] = await Promise.all([getLeads(), getLeadStats()])
  return <LeadsClient leads={leads} stats={stats} />
}