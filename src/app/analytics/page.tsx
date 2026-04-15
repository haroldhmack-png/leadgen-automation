import { TrendingUp, Users, Send, DollarSign, Target } from 'lucide-react'
import { prisma } from '@/lib/db'

async function getAnalytics() {
  const [
    totalLeads,
    enrichedLeads,
    companies,
    campaigns,
    activeCampaigns,
    totalSent,
    redditPosts,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.count({ where: { apolloEnriched: true } }),
    prisma.company.count(),
    prisma.campaign.count(),
    prisma.campaign.count({ where: { status: 'active' } }),
    prisma.campaign.aggregate({ _sum: { emailsSent: true } }),
    prisma.redditPost.count(),
  ])

  const bySource = await prisma.company.groupBy({
    by: ['sourceType'],
    _count: true,
  })

  const byStage = await prisma.lead.groupBy({
    by: ['pipelineStage'],
    _count: true,
  })

  return {
    totalLeads,
    enrichedLeads,
    companies,
    campaigns,
    activeCampaigns,
    totalSent: totalSent._sum.emailsSent || 0,
    redditPosts,
    bySource,
    byStage,
  }
}

export default async function AnalyticsPage() {
  const analytics = await getAnalytics()

  const cards = [
    { title: 'Total Leads', value: analytics.totalLeads, icon: Users, color: 'text-blue-600' },
    { title: 'Enriched', value: analytics.enrichedLeads, icon: Target, color: 'text-green-600' },
    { title: 'Companies', value: analytics.companies, icon: TrendingUp, color: 'text-purple-600' },
    { title: 'Active Campaigns', value: analytics.activeCampaigns, icon: Send, color: 'text-orange-600' },
    { title: 'Emails Sent', value: analytics.totalSent, icon: Send, color: 'text-teal-600' },
    { title: 'Reddit Posts', value: analytics.redditPosts, icon: TrendingUp, color: 'text-red-600' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-cream-900">Analytics</h1>
        <p className="text-cream-500">Platform performance overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.title} className="bg-cream-100 border border-cream-200 rounded-xl p-4">
              <Icon className={`w-5 h-5 ${card.color} mb-2`} />
              <p className="text-2xl font-bold text-cream-900">{card.value}</p>
              <p className="text-sm text-cream-500">{card.title}</p>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-cream-900 mb-4">Leads by Pipeline Stage</h2>
          <div className="space-y-2">
            {analytics.byStage.map((stage) => (
              <div key={stage.pipelineStage} className="flex items-center justify-between">
                <span className="text-sm text-cream-700 capitalize">{stage.pipelineStage}</span>
                <span className="text-sm font-medium text-cream-900">{stage._count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-cream-100 border border-cream-200 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-cream-900 mb-4">Companies by Source</h2>
          <div className="space-y-2">
            {analytics.bySource.map((source) => (
              <div key={source.sourceType} className="flex items-center justify-between">
                <span className="text-sm text-cream-700 capitalize">{source.sourceType}</span>
                <span className="text-sm font-medium text-cream-900">{source._count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}