import { cookies } from 'next/headers'

const AUTH_COOKIE = 'auth_token'
const AUTH_EXPIRY = 60 * 60 * 24 * 7 // 7 days

const AUTH_SECRET = process.env.APP_PASSWORD || 'demo'

function createHmacToken(password: string): string {
  const payload = `${password}:${AUTH_SECRET}`
  let hash = 0
  for (let i = 0; i < payload.length; i++) {
    const char = payload.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return Math.abs(hash).toString(16)
}

export function createAuthToken(password: string): string {
  return createHmacToken(password)
}

export function verifyAuthToken(token: string): boolean {
  if (!token) return false
  const validToken = createAuthToken(AUTH_SECRET)
  return token === validToken
}

export async function setAuthCookie(password: string) {
  const token = createAuthToken(password)
  cookies().set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: AUTH_EXPIRY,
    path: '/',
  })
}

export async function getAuthCookie(): Promise<string | undefined> {
  return cookies().get(AUTH_COOKIE)?.value
}

export async function clearAuthCookie() {
  cookies().delete(AUTH_COOKIE)
}

export function isAuthenticated(request: Request): boolean {
  const cookieHeader = request.headers.get('cookie')
  if (!cookieHeader) return false
  
  const cookiePairs = cookieHeader.split('; ').map(c => c.split('='))
  const cookies: Record<string, string> = {}
  for (const [key, value] of cookiePairs) {
    cookies[key] = value
  }
  const token = cookies[AUTH_COOKIE]
  return verifyAuthToken(token || '')
}