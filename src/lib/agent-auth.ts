import { NextRequest } from 'next/server'

export function validateAgentKey(req: NextRequest): boolean {
  const auth = req.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return false
  return auth.slice(7) === process.env.AGENT_API_KEY
}

export function agentUnauthorized() {
  return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
}

export function agentError(error: string, code = 'INTERNAL_ERROR') {
  return Response.json({ success: false, error, code }, { status: 500 })
}

export function agentSuccess<T>(data: T, meta?: { count?: number }) {
  return Response.json({
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  })
}