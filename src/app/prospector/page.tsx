import { MessageSquare, Globe, MapPin, ArrowRight } from 'lucide-react'
import Link from 'next/link'

export default function ProspectorPage() {
  const modules = [
    {
      name: 'Reddit',
      description: 'Search subreddits for pain points and leads',
      icon: MessageSquare,
      href: '/prospector/reddit',
      color: 'bg-orange-100 text-orange-600',
    },
    {
      name: 'Website',
      description: 'Scrape company websites for data',
      icon: Globe,
      href: '/prospector/website',
      color: 'bg-blue-100 text-blue-600',
    },
    {
      name: 'Google Maps',
      description: 'Find local businesses near you',
      icon: MapPin,
      href: '/prospector/google-maps',
      color: 'bg-green-100 text-green-600',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-cream-900">Prospector</h1>
          <p className="text-cream-500">Discover new leads from multiple sources</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {modules.map((module) => {
          const Icon = module.icon
          return (
            <Link
              key={module.name}
              href={module.href}
              className="bg-cream-100 border border-cream-200 rounded-xl p-6 hover:shadow-cream-md transition-all group"
            >
              <div className={`p-3 w-fit rounded-lg ${module.color} mb-4`}>
                <Icon className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-cream-900">{module.name}</h2>
              <p className="text-sm text-cream-500 mt-1">{module.description}</p>
              <div className="flex items-center gap-2 mt-4 text-sm text-cream-700 group-hover:translate-x-1 transition-transform">
                Get started <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}