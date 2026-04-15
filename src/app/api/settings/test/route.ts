import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'
import { getSetting } from '@/lib/utils/get-setting'

type Platform = 'openrouter' | 'apollo' | 'instantly' | 'linkedin' | 'google_ads' | 'reddit' | 'database'

async function testOpenRouter() {
  const apiKey = await getSetting('OPENROUTER_API_KEY')
  if (!apiKey) return { ok: false, message: 'OPENROUTER_API_KEY not set' }
  try {
    const res = await axios.get('https://openrouter.ai/api/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 8000,
    })
    const model = (res.data?.data as Array<{ id: string }> | undefined)?.find(
      (m) => m.id === 'minimax/minimax-2.7'
    )
    return {
      ok: res.status === 200,
      message: model
        ? 'Connected — minimax/minimax-2.7 available'
        : 'Connected — minimax/minimax-2.7 not listed (may still work)',
    }
  } catch {
    return { ok: false, message: 'API key invalid or OpenRouter unreachable' }
  }
}

async function testApollo() {
  const apiKey = await getSetting('APOLLO_API_KEY')
  if (!apiKey) return { ok: false, message: 'APOLLO_API_KEY not set' }
  try {
    const res = await axios.get('https://api.apollo.io/v1/auth/health', {
      params: { api_key: apiKey },
      timeout: 8000,
    })
    return { ok: res.status === 200, message: 'Connected — Apollo API responding' }
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } }).response?.status
    if (status === 401) return { ok: false, message: 'Invalid API key' }
    return { ok: false, message: 'Connection failed' }
  }
}

async function testInstantly() {
  const apiKey = await getSetting('INSTANTLY_API_KEY')
  if (!apiKey) return { ok: false, message: 'INSTANTLY_API_KEY not set' }
  try {
    const res = await axios.get('https://api.instantly.ai/api/v1/campaign/list', {
      params: { api_key: apiKey, limit: 1 },
      timeout: 8000,
    })
    return { ok: res.status === 200, message: 'Connected — Instantly API responding' }
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } }).response?.status
    if (status === 401 || status === 403) return { ok: false, message: 'Invalid API key' }
    return { ok: false, message: 'Connection failed' }
  }
}

async function testReddit() {
  try {
    const res = await axios.get('https://www.reddit.com/r/test/about.json', {
      headers: { 'User-Agent': 'LeadGenBot/1.0' },
      timeout: 8000,
    })
    return { ok: res.status === 200, message: 'Reddit public API accessible (no key required)' }
  } catch {
    return { ok: false, message: 'Reddit API unreachable' }
  }
}

async function testLinkedIn() {
  const hasClientId = !!(await getSetting('LINKEDIN_CLIENT_ID'))
  const hasClientSecret = !!(await getSetting('LINKEDIN_CLIENT_SECRET'))
  const hasAccessToken = !!(await getSetting('LINKEDIN_ACCESS_TOKEN'))
  if (!hasClientId || !hasClientSecret) return { ok: false, message: 'LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET required' }
  if (!hasAccessToken) return { ok: false, message: 'Client credentials set — connect your LinkedIn account for an access token' }
  return { ok: true, message: 'LinkedIn credentials configured' }
}

async function testGoogleAds() {
  const hasDeveloperToken = !!(await getSetting('GOOGLE_ADS_DEVELOPER_TOKEN'))
  const hasClientId = !!(await getSetting('GOOGLE_ADS_CLIENT_ID'))
  const hasRefreshToken = !!(await getSetting('GOOGLE_ADS_REFRESH_TOKEN'))
  const hasCustomerId = !!(await getSetting('GOOGLE_ADS_CUSTOMER_ID'))
  if (!hasDeveloperToken) return { ok: false, message: 'GOOGLE_ADS_DEVELOPER_TOKEN not set' }
  if (!hasClientId || !hasRefreshToken) return { ok: false, message: 'Google OAuth credentials incomplete' }
  if (!hasCustomerId) return { ok: false, message: 'GOOGLE_ADS_CUSTOMER_ID not set' }
  return { ok: true, message: 'All Google Ads credentials configured' }
}

async function testDatabase() {
  try {
    const { prisma } = await import('@/lib/db')
    await prisma.$queryRaw`SELECT 1`
    return { ok: true, message: 'SQLite database connected' }
  } catch {
    return { ok: false, message: 'Database connection failed' }
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { platform } = body as { platform: Platform }

  const start = Date.now()
  let result: { ok: boolean; message: string }

  switch (platform) {
    case 'openrouter': result = await testOpenRouter(); break
    case 'apollo':     result = await testApollo();     break
    case 'instantly':  result = await testInstantly();  break
    case 'reddit':     result = await testReddit();     break
    case 'linkedin':   result = await testLinkedIn();   break
    case 'google_ads': result = await testGoogleAds(); break
    case 'database':   result = await testDatabase();   break
    default:           result = { ok: false, message: 'Unknown platform' }
  }

  return NextResponse.json({ ...result, latency: Date.now() - start })
}
