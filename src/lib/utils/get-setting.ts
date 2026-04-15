import { prisma } from '@/lib/db'

const CACHE_TTL = 30000
let cache: { data: Record<string, string>; timestamp: number } | null = null

export async function getSetting(key: string): Promise<string> {
  const now = Date.now()
  if (!cache || now - cache.timestamp > CACHE_TTL) {
    const settings = await prisma.appSetting.findMany()
    const map: Record<string, string> = {}
    for (const s of settings) map[s.key] = s.value
    cache = { data: map, timestamp: now }
  }
  if (cache.data[key] && cache.data[key].length > 0) return cache.data[key]
  
  // Also check env if DB is empty or key not in DB
  const envValue = process.env[key]
  if (envValue) return envValue
  
  const envMap: Record<string, () => string> = {
    OPENROUTER_API_KEY: () => process.env.OPENROUTER_API_KEY || '',
    APOLLO_API_KEY: () => process.env.APOLLO_API_KEY || '',
    INSTANTLY_API_KEY: () => process.env.INSTANTLY_API_KEY || '',
    LINKEDIN_CLIENT_ID: () => process.env.LINKEDIN_CLIENT_ID || '',
    LINKEDIN_CLIENT_SECRET: () => process.env.LINKEDIN_CLIENT_SECRET || '',
    LINKEDIN_ACCESS_TOKEN: () => process.env.LINKEDIN_ACCESS_TOKEN || '',
    GOOGLE_ADS_DEVELOPER_TOKEN: () => process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '',
    GOOGLE_ADS_CLIENT_ID: () => process.env.GOOGLE_ADS_CLIENT_ID || '',
    GOOGLE_ADS_CLIENT_SECRET: () => process.env.GOOGLE_ADS_CLIENT_SECRET || '',
    GOOGLE_ADS_REFRESH_TOKEN: () => process.env.GOOGLE_ADS_REFRESH_TOKEN || '',
    GOOGLE_ADS_CUSTOMER_ID: () => process.env.GOOGLE_ADS_CUSTOMER_ID || '',
    AGENT_API_KEY: () => process.env.AGENT_API_KEY || '',
    APP_PASSWORD: () => process.env.APP_PASSWORD || '',
  }
  
  if (envMap[key]) return envMap[key]()
  return ''
}

export async function hasApiKey(key: string): Promise<boolean> {
  return (await getSetting(key)).length > 0
}

export function clearSettingCache() {
  cache = null
}