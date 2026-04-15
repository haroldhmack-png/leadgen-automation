'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Search,
  Users,
  Send,
  Columns,
  BarChart2,
  TrendingUp,
  Settings,
  MessageSquare,
  Globe,
  MapPin,
  Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type NavChild = { name: string; href: string }
type NavItem = {
  name: string
  href: string
  icon: React.ElementType
  children?: NavChild[]
}
type NavSection = { label?: string; items: NavItem[] }

const navSections: NavSection[] = [
  {
    items: [
      { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Automation', href: '/automation', icon: Zap },
    ],
  },
  {
    label: 'DISCOVER',
    items: [
      {
        name: 'Prospector', href: '/prospector', icon: Search,
        children: [
          { name: 'Reddit', href: '/prospector/reddit' },
          { name: 'Website', href: '/prospector/website' },
          { name: 'Google Maps', href: '/prospector/google-maps' },
        ],
      },
      { name: 'Lead Hub', href: '/leads', icon: Users },
    ],
  },
  {
    label: 'OUTREACH',
    items: [
      {
        name: 'Outbound', href: '/outbound', icon: Send,
        children: [
          { name: 'Campaigns', href: '/outbound/campaigns' },
          { name: 'Enrichment', href: '/outbound/enrichment' },
        ],
      },
      { name: 'Pipeline', href: '/pipeline', icon: Columns },
    ],
  },
  {
    label: 'PERFORMANCE',
    items: [
      {
        name: 'Ads Monitor', href: '/ads', icon: BarChart2,
        children: [
          { name: 'LinkedIn', href: '/ads/linkedin' },
          { name: 'Google Ads', href: '/ads/google' },
        ],
      },
      { name: 'Analytics', href: '/analytics', icon: TrendingUp },
    ],
  },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-60 flex flex-col h-full bg-[#2C1A08] border-r border-[#1a0f04] flex-shrink-0 fixed left-0 top-0 bottom-0">
      {/* Brand */}
      <div className="px-4 py-5 border-b border-[#3d2408]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center flex-shrink-0 shadow-lg">
            <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-[15px] font-bold text-cream-50 leading-none tracking-tight">LeadGen</h1>
            <p className="text-[11px] text-[#a07850] mt-0.5 leading-none">Automation Platform</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-5 scrollbar-thin">
        {navSections.map((section, si) => (
          <div key={si}>
            {section.label && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-widest text-[#6b4a2a] uppercase">
                {section.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const isParentActive = pathname === item.href || pathname.startsWith(item.href + '/')
                const Icon = item.icon
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={cn(
                        'group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 relative',
                        isParentActive
                          ? 'bg-[#5c3a18]/60 text-cream-50'
                          : 'text-[#c9a87a] hover:bg-[#3d2408] hover:text-cream-100'
                      )}
                    >
                      {isParentActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-amber-400" />
                      )}
                      <Icon className={cn(
                        'w-4 h-4 flex-shrink-0 transition-colors',
                        isParentActive ? 'text-amber-400' : 'text-[#8a6040] group-hover:text-[#c9a87a]'
                      )} />
                      <span>{item.name}</span>
                    </Link>
                    {item.children && isParentActive && (
                      <ul className="mt-0.5 ml-3 pl-4 border-l border-[#3d2408] space-y-0.5">
                        {item.children.map((child) => {
                          const isChildActive = pathname === child.href
                          return (
                            <li key={child.name}>
                              <Link
                                href={child.href}
                                className={cn(
                                  'flex items-center py-1.5 px-2 rounded-md text-[12.5px] transition-all duration-150',
                                  isChildActive
                                    ? 'text-amber-300 font-semibold'
                                    : 'text-[#9b7050] hover:text-[#c9a87a]'
                                )}
                              >
                                {child.name}
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-2 py-3 border-t border-[#3d2408] space-y-0.5">
        <Link
          href="/settings"
          className={cn(
            'group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 relative',
            pathname === '/settings'
              ? 'bg-[#5c3a18]/60 text-cream-50'
              : 'text-[#c9a87a] hover:bg-[#3d2408] hover:text-cream-100'
          )}
        >
          {pathname === '/settings' && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-amber-400" />
          )}
          <Settings className={cn(
            'w-4 h-4 flex-shrink-0',
            pathname === '/settings' ? 'text-amber-400' : 'text-[#8a6040] group-hover:text-[#c9a87a]'
          )} />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  )
}
