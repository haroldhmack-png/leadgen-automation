import { prisma } from '@/lib/db'
import { CampaignsClient } from '@/components/campaigns/CampaignsClient'

async function getCampaigns() {
  return await prisma.campaign.findMany({
    orderBy: { createdAt: 'desc' },
    take: 20,
  })
}

export default async function CampaignsPage() {
  const campaigns = await getCampaigns()
  return <CampaignsClient campaigns={campaigns} />
}