'use client'

import { Bell, Search, ChevronDown } from 'lucide-react'

export function TopBar() {
  return (
    <header className="h-14 bg-cream-50 border-b border-cream-200 flex items-center justify-between px-5 flex-shrink-0 sticky top-0 z-10">
      {/* Search */}
      <div className="relative w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-cream-500 pointer-events-none" />
        <input
          type="text"
          placeholder="Search leads, campaigns..."
          className="w-full pl-9 pr-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm text-cream-900 placeholder-cream-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all"
        />
        <kbd className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-cream-200 text-cream-600 border border-cream-300 select-none">
          ⌘K
        </kbd>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1">
        {/* Notification bell */}
        <button
          aria-label="Notifications"
          className="relative p-2 text-cream-600 hover:bg-cream-200 rounded-lg transition-colors"
        >
          <Bell className="w-4.5 h-4.5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full border-2 border-cream-50" />
        </button>

        {/* Divider */}
        <div className="w-px h-6 bg-cream-300 mx-2" />

        {/* User profile */}
        <button className="flex items-center gap-2.5 pl-1 pr-2 py-1.5 rounded-lg hover:bg-cream-200 transition-colors group">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center flex-shrink-0 shadow-sm">
            <span className="text-[11px] font-bold text-white">A</span>
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-[13px] font-semibold text-cream-900 leading-none">Admin</p>
            <p className="text-[11px] text-cream-600 mt-0.5 leading-none">Owner</p>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-cream-500 group-hover:text-cream-700 transition-colors" />
        </button>
      </div>
    </header>
  )
}
