import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess } from '@/lib/agent-auth'
import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  // Trigger the ads sync Inngest function
  await inngest.send({ name: 'inngest/function.invoked', data: { function_id: 'ads-sync-cron' } })

  // Also record the sync attempt in settings
  await prisma.appSetting.upsert({
    where: { key: 'ads_sync_requested' },
    update: { value: new Date().toISOString() },
    create: { key: 'ads_sync_requested', value: new Date().toISOString() },
  })

  return agentSuccess({ triggered: true, timestamp: new Date().toISOString() })
}
