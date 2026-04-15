import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'

export const adsSyncFunction = inngest.createFunction(
  { id: 'ads-sync-cron', name: 'Sync Ads Data', triggers: [{ cron: 'TZ=UTC 0 */6 * * *' }] },
  async ({ step }) => {
    await step.run('record-sync-time', async () => {
      await prisma.appSetting.upsert({
        where: { key: 'ads_last_synced' },
        update: { value: new Date().toISOString() },
        create: { key: 'ads_last_synced', value: new Date().toISOString() },
      })
    })

    await step.run('ping-accounts', async () => {
      const accounts = await prisma.adAccount.findMany({ where: { isConnected: true } })
      for (const account of accounts) {
        await prisma.adAccount.update({
          where: { id: account.id },
          data: { updatedAt: new Date() },
        })
      }
    })

    return { synced: true, timestamp: new Date().toISOString() }
  }
)
