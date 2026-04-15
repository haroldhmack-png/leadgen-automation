import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { clearSettingCache } from '@/lib/utils/get-setting'

const ALL_KEYS = [
  'OPENROUTER_API_KEY',
  'APOLLO_API_KEY',
  'INSTANTLY_API_KEY',
  'LINKEDIN_CLIENT_ID',
  'LINKEDIN_CLIENT_SECRET',
  'LINKEDIN_ACCESS_TOKEN',
  'GOOGLE_ADS_DEVELOPER_TOKEN',
  'GOOGLE_ADS_CLIENT_ID',
  'GOOGLE_ADS_CLIENT_SECRET',
  'GOOGLE_ADS_REFRESH_TOKEN',
  'GOOGLE_ADS_CUSTOMER_ID',
  'AGENT_API_KEY',
  'INNGEST_EVENT_KEY',
  'APP_PASSWORD',
]

// Build full configuration from env vars only
function getApiStatus() {
  return {
    openrouter: !!process.env.OPENROUTER_API_KEY,
    apollo: !!process.env.APOLLO_API_KEY,
    instantly: !!process.env.INSTANTLY_API_KEY,
    linkedinClientId: !!process.env.LINKEDIN_CLIENT_ID,
    linkedinAccessToken: !!process.env.LINKEDIN_ACCESS_TOKEN,
    googleAdsDeveloperToken: !!process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
    googleAdsCustomerId: !!process.env.GOOGLE_ADS_CUSTOMER_ID,
    agentApiKey: !!process.env.AGENT_API_KEY,
    inngest: !!(process.env.INNGEST_EVENT_KEY && process.env.INNGEST_EVENT_KEY !== 'local-dev-key'),
  }
}

// Build config with source info (env vs db) and masked values for UI
function getFullConfig() {
  const dbSettings = ALL_KEYS.reduce((acc, key) => {
    acc[key] = { value: '', source: 'none' }
    return acc
  }, {} as Record<string, { value: string; source: 'env' | 'db' | 'none' }>)

  for (const key of ALL_KEYS) {
    const envValue = process.env[key]
    if (envValue) {
      dbSettings[key] = { value: envValue.slice(0, 6) + '****', source: 'env' }
    }
  }

  return dbSettings
}

export async function GET() {
  const dbSettings = await prisma.appSetting.findMany()
  const dbMap: Record<string, string> = {}
  for (const s of dbSettings) {
    dbMap[s.key] = s.value
  }

  const apiStatus = {
    openrouter: !!(process.env.OPENROUTER_API_KEY || dbMap.OPENROUTER_API_KEY),
    apollo: !!(process.env.APOLLO_API_KEY || dbMap.APOLLO_API_KEY),
    instantly: !!(process.env.INSTANTLY_API_KEY || dbMap.INSTANTLY_API_KEY),
    linkedinClientId: !!(process.env.LINKEDIN_CLIENT_ID || dbMap.LINKEDIN_CLIENT_ID),
    linkedinAccessToken: !!(process.env.LINKEDIN_ACCESS_TOKEN || dbMap.LINKEDIN_ACCESS_TOKEN),
    googleAdsDeveloperToken: !!(process.env.GOOGLE_ADS_DEVELOPER_TOKEN || dbMap.GOOGLE_ADS_DEVELOPER_TOKEN),
    googleAdsCustomerId: !!(process.env.GOOGLE_ADS_CUSTOMER_ID || dbMap.GOOGLE_ADS_CUSTOMER_ID),
    agentApiKey: !!(process.env.AGENT_API_KEY || dbMap.AGENT_API_KEY),
    inngest: !!(process.env.INNGEST_EVENT_KEY || dbMap.INNGEST_EVENT_KEY),
  }

  const fullConfig: Record<string, { value: string; source: 'env' | 'db' | 'none' }> = {}
  for (const key of ALL_KEYS) {
    const envValue = process.env[key]
    const dbValue = dbMap[key]
    if (envValue) {
      fullConfig[key] = { value: envValue.slice(0, 6) + '****', source: 'env' }
    } else if (dbValue) {
      fullConfig[key] = { value: dbValue.slice(0, 6) + '****', source: 'db' }
    } else {
      fullConfig[key] = { value: '', source: 'none' }
    }
  }

  const appSettings: Record<string, string> = {}
  for (const s of dbSettings) {
    if (!ALL_KEYS.includes(s.key)) {
      appSettings[s.key] = s.value
    }
  }

  return NextResponse.json({ apiStatus, appSettings, fullConfig })
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()

    for (const [key, value] of Object.entries(body)) {
      if (typeof value !== 'string') continue
      await prisma.appSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      })
    }

    clearSettingCache()
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}
