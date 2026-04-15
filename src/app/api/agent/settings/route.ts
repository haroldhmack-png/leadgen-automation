import { NextRequest } from 'next/server'
import { validateAgentKey, agentUnauthorized, agentSuccess, agentError } from '@/lib/agent-auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  const settings = await prisma.appSetting.findMany()
  
  const settingsMap: Record<string, string> = {}
  for (const s of settings) {
    settingsMap[s.key] = s.value
  }

  return agentSuccess(settingsMap)
}

export async function PATCH(request: NextRequest) {
  if (!validateAgentKey(request)) return agentUnauthorized()

  try {
    const body = await request.json()
    
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return agentError('Invalid settings format - expected object')
    }

    const keys = Object.keys(body)
    const values = Object.values(body)

    for (let i = 0; i < keys.length; i++) {
      await prisma.appSetting.upsert({
        where: { key: keys[i] },
        create: { key: keys[i], value: String(values[i]) },
        update: { value: String(values[i]) },
      })
    }

    return agentSuccess({ updated: keys.length })
  } catch {
    return agentError('Invalid settings format')
  }
}