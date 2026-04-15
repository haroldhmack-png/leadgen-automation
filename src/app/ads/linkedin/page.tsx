import { BarChart2, Link2, RefreshCw } from 'lucide-react'
import { prisma } from '@/lib/db'

async function getLinkedInData() {
  const accounts = await prisma.adAccount.findMany({
    where: { platform: 'linkedin' },
    include: { adCampaigns: { include: { metrics: { orderBy: { date: 'desc' }, take: 30 } } } },
  })

  const totalSpend = accounts.reduce((sum, acc) => {
    return sum + acc.adCampaigns.reduce((cs, c) => cs + c.metrics.reduce((ms, m) => ms + m.spend, 0), 0)
  }, 0)

  return { accounts, totalSpend }
}

export default async function LinkedInAdsPage() {
  const { accounts, totalSpend } = await getLinkedInData()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-cream-900">LinkedIn Ads</h1>
          <p className="text-cream-500">Campaign performance</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800">
          <RefreshCw className="w-4 h-4" />
          Sync
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
          <p className="text-sm text-cream-500">Accounts</p>
          <p className="text-2xl font-bold text-cream-900">{accounts.length}</p>
        </div>
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
          <p className="text-sm text-cream-500">Campaigns</p>
          <p className="text-2xl font-bold text-cream-900">
            {accounts.reduce((s, a) => s + a.adCampaigns.length, 0)}
          </p>
        </div>
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
          <p className="text-sm text-cream-500">Total Spend</p>
          <p className="text-2xl font-bold text-cream-900">${totalSpend.toFixed(2)}</p>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-8 text-center">
          <Link2 className="w-8 h-8 text-cream-500 mx-auto mb-2" />
          <p className="text-cream-500">No LinkedIn Ads accounts connected</p>
          <button className="mt-4 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg">
            Connect Account
          </button>
        </div>
      ) : (
        accounts.map((account) => (
          <div key={account.id} className="bg-cream-100 border border-cream-200 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-cream-900">{account.accountName}</h2>
            <p className="text-sm text-cream-500">{account.adCampaigns.length} campaigns</p>
          </div>
        ))
      )}
    </div>
  )
}