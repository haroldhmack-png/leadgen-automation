import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isAuthenticated } from '@/lib/auth'

const protectedPaths = ['/dashboard', '/leads', '/outbound', '/pipeline', '/ads', '/analytics', '/prospector', '/settings']

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === '/login' || pathname.startsWith('/api/auth') || pathname.startsWith('/api/settings') || pathname.startsWith('/api/agent')) {
    return NextResponse.next()
  }

  const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path))

  if (!isProtectedPath) {
    return NextResponse.next()
  }

  if (!isAuthenticated(request)) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/leads/:path*', '/outbound/:path*', '/pipeline/:path*', '/ads/:path*', '/analytics/:path*', '/prospector/:path*'],
}