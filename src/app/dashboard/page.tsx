import { Users, TrendingUp, Send, DollarSign, ArrowUpRight, ArrowDownRight, CheckCircle, XCircle, Clock } from 'lucide-react'
import { prisma } from '@/lib/db'

async function getDashboardStats() {
  const [
    totalLeads,
    enrichedLeads,
    companies,
    activeCampaigns,
    totalSentAgg,
    adAccounts,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.count({ where: { apolloEnriched: true } }),
    prisma.company.count(),
    prisma.campaign.count({ where: { status: 'active' } }),
    prisma.campaign.aggregate({ _sum: { emailsSent: true } }),
    prisma.adAccount.findMany({ include: { adCampaigns: { include: { metrics: true } } } }),
  ])

  const adSpend = adAccounts.reduce((sum, acc) => {
    return sum + acc.adCampaigns.reduce((cs, c) => cs + c.metrics.reduce((ms, m) => ms + m.spend, 0), 0)
  }, 0)

  return { totalLeads, enrichedLeads, companies, activeCampaigns, totalSent: totalSentAgg._sum.emailsSent ?? 0, adSpend }
}

async function getRecentActivity() {
  const [pipelineEvents, completedJobs, newLeads] = await Promise.all([
    prisma.pipelineEvent.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: { lead: { include: { company: true } } },
    }),
    prisma.scrapingJob.findMany({
      where: { status: 'completed' },
      take: 5,
      orderBy: { completedAt: 'desc' },
    }),
    prisma.lead.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { company: true },
    }),
  ])

  type ActivityItem = { type: string; text: string; subtext: string; time: Date }
  const activities: ActivityItem[] = [
    ...pipelineEvents.map(e => ({
      type: 'pipeline',
      text: `${[e.lead.firstName, e.lead.lastName].filter(Boolean).join(' ') || 'Lead'} → ${e.toStage}`,
      subtext: e.lead.company.name,
      time: e.createdAt,
    })),
    ...completedJobs.map(j => ({
      type: 'scrape',
      text: `${j.type.replace(/_/g, ' ')} completed`,
      subtext: `${j.itemsFound} items found`,
      time: j.completedAt ?? j.createdAt,
    })),
    ...newLeads.map(l => ({
      type: 'lead',
      text: `New lead: ${[l.firstName, l.lastName].filter(Boolean).join(' ') || 'Unknown'}`,
      subtext: l.company.name,
      time: l.createdAt,
    })),
  ]

  return activities
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 8)
}

import { getSetting } from '@/lib/utils/get-setting'

async function getSystemStatus() {
  const [openrouter, apollo, instantly, linkedin, googleAds, agentKey] = await Promise.all([
    getSetting('OPENROUTER_API_KEY'),
    getSetting('APOLLO_API_KEY'),
    getSetting('INSTANTLY_API_KEY'),
    getSetting('LINKEDIN_ACCESS_TOKEN'),
    getSetting('GOOGLE_ADS_DEVELOPER_TOKEN'),
    getSetting('AGENT_API_KEY'),
  ])
  return [
    { label: 'Database', ok: true, detail: 'SQLite connected' },
    { label: 'OpenRouter AI', ok: !!openrouter, detail: openrouter ? 'minimax-2.7 ready' : 'OPENROUTER_API_KEY missing' },
    { label: 'Apollo.io', ok: !!apollo, detail: apollo ? 'Key configured' : 'APOLLO_API_KEY missing' },
    { label: 'Instantly.ai', ok: !!instantly, detail: instantly ? 'Key configured' : 'INSTANTLY_API_KEY missing' },
    { label: 'LinkedIn Ads', ok: !!linkedin, detail: linkedin ? 'Token configured' : 'Not connected' },
    { label: 'Google Ads', ok: !!googleAds, detail: googleAds ? 'Token configured' : 'Not connected' },
    { label: 'OpenClaw Agent', ok: !!agentKey, detail: agentKey ? 'API key set' : 'AGENT_API_KEY missing' },
  ]
}

function timeAgo(date: Date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

const activityDot: Record<string, string> = {
  pipeline: 'bg-blue-500',
  scrape: 'bg-amber-500',
  lead: 'bg-green-500',
}

export default async function DashboardPage() {
  const [stats, activity, systemStatus] = await Promise.all([
    getDashboardStats(),
    getRecentActivity(),
    Promise.resolve(getSystemStatus()),
  ])

  const kpis = [
    { title: 'Total Leads', value: stats.totalLeads, sub: `${stats.enrichedLeads} enriched`, icon: Users, trend: null },
    { title: 'Active Campaigns', value: stats.activeCampaigns, sub: 'email campaigns', icon: Send, trend: null },
    { title: 'Emails Sent', value: stats.totalSent.toLocaleString(), sub: 'all time', icon: TrendingUp, trend: null },
    { title: 'Ad Spend', value: `$${stats.adSpend.toFixed(0)}`, sub: 'tracked', icon: DollarSign, trend: null },
  ]

  const connectedCount = systemStatus.filter(s => s.ok).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-cream-900">Overview</h1>
          <p className="text-cream-500">Your lead generation performance at a glance</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-cream-100 border border-cream-200 rounded-lg">
          <span className={`w-2 h-2 rounded-full ${connectedCount >= 3 ? 'bg-green-500' : 'bg-amber-400'}`} />
          <span className="text-sm text-cream-700">{connectedCount}/{systemStatus.length} services configured</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div key={kpi.title} className="bg-cream-100 border-l-4 border-cream-600 rounded-xl shadow-cream-md p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-cream-500">{kpi.title}</p>
                  <p className="text-2xl font-bold text-cream-900 mt-1">{kpi.value}</p>
                  <p className="text-xs text-cream-500 mt-1">{kpi.sub}</p>
                </div>
                <div className="p-3 bg-cream-200 rounded-lg">
                  <Icon className="w-6 h-6 text-cream-700" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity — pulled from DB */}
        <div className="bg-cream-100 border border-cream-200 rounded-xl shadow-cream-sm p-6">
          <h2 className="text-lg font-semibold text-cream-900 mb-4">Recent Activity</h2>
          {activity.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-cream-400">
              <Clock className="w-8 h-8 mb-2" />
              <p className="text-sm">No activity yet. Start prospecting to see events here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activity.map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${activityDot[item.type] ?? 'bg-cream-400'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-cream-900 truncate">{item.text}</p>
                    <p className="text-xs text-cream-500">{item.subtext} · {timeAgo(item.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* System Status — real env var checks */}
        <div className="bg-cream-100 border border-cream-200 rounded-xl shadow-cream-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-cream-900">System Status</h2>
            <a href="/settings" className="text-xs text-cream-600 hover:text-cream-800 underline">Configure →</a>
          </div>
          <div className="space-y-2">
            {systemStatus.map((s) => (
              <div key={s.label} className="flex items-center justify-between p-2.5 bg-cream-200 rounded-lg">
                <div className="flex items-center gap-2">
                  {s.ok
                    ? <CheckCircle className="w-4 h-4 text-green-600" />
                    : <XCircle className="w-4 h-4 text-red-400" />}
                  <span className="text-sm text-cream-700">{s.label}</span>
                </div>
                <span className={`text-xs font-medium ${s.ok ? 'text-green-600' : 'text-red-400'}`}>
                  {s.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
          <p className="text-xs text-cream-500 mb-1">Companies</p>
          <p className="text-xl font-bold text-cream-900">{stats.companies}</p>
        </div>
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
          <p className="text-xs text-cream-500 mb-1">Enriched Leads</p>
          <p className="text-xl font-bold text-cream-900">{stats.enrichedLeads}</p>
        </div>
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
          <p className="text-xs text-cream-500 mb-1">Enrich Rate</p>
          <p className="text-xl font-bold text-cream-900">
            {stats.totalLeads > 0 ? Math.round((stats.enrichedLeads / stats.totalLeads) * 100) : 0}%
          </p>
        </div>
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
          <p className="text-xs text-cream-500 mb-1">Active Campaigns</p>
          <p className="text-xl font-bold text-cream-900">{stats.activeCampaigns}</p>
        </div>
      </div>
    </div>
  )
}
