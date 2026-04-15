'use client'

import { useState } from 'react'
import { MapPin, Loader2, Star, Phone, Globe, Plus } from 'lucide-react'

interface Place {
  name: string
  address?: string
  phone?: string
  rating?: number
  reviewCount?: number
  website?: string
  placeId?: string
  category?: string
}

interface ScrapeResult {
  success: boolean
  places: Place[]
  savedCount: number
  jobId: string
}

export default function GoogleMapsProspectorPage() {
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [limit, setLimit] = useState(20)
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<ScrapeResult | null>(null)
  const [error, setError] = useState('')

  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!category || !city) return
    setIsLoading(true)
    setError('')
    setResult(null)

    try {
      const res = await fetch('/api/scraping/google-maps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, city, state, limit }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Failed to scrape')
      } else {
        setResult(data)
      }
    } catch {
      setError('Network error')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-cream-900">Google Maps Prospector</h1>
        <p className="text-cream-500">Discover local businesses by category and location</p>
      </div>

      <div className="bg-cream-100 border border-cream-200 rounded-xl p-6">
        <form onSubmit={handleScrape} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-cream-700 mb-1">Business Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="dental clinic"
                className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-cream-600"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-cream-700 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Austin"
                className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-cream-600"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-cream-700 mb-1">State (optional)</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="TX"
                className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-cream-600"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-40">
              <label className="block text-sm font-medium text-cream-700 mb-1">Max results</label>
              <select
                value={limit}
                onChange={(e) => setLimit(parseInt(e.target.value))}
                className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 focus:outline-none focus:border-cream-600"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex-1">
              <div className="mt-6">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800 disabled:opacity-50 font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                  {isLoading ? 'Searching...' : 'Find Businesses'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {result && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-cream-900">
              {result.places.length} businesses found
            </h2>
            {result.savedCount > 0 && (
              <span className="text-sm text-green-600">{result.savedCount} saved to Lead Hub</span>
            )}
          </div>

          {result.places.length === 0 ? (
            <div className="bg-cream-100 border border-cream-200 rounded-xl p-8 text-center">
              <MapPin className="w-8 h-8 text-cream-400 mx-auto mb-2" />
              <p className="text-cream-500">No businesses found for this search. Try a different category or location.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.places.map((place, i) => (
                <div key={i} className="bg-cream-100 border border-cream-200 rounded-xl p-4 hover:border-cream-400 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-cream-900 truncate">{place.name}</h3>
                      {place.rating !== undefined && (
                        <div className="flex items-center gap-1 mt-1">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span className="text-xs font-medium text-cream-700">{place.rating}</span>
                          {place.reviewCount !== undefined && (
                            <span className="text-xs text-cream-500">({place.reviewCount} reviews)</span>
                          )}
                          {place.rating >= 3.0 && place.rating <= 4.2 && (
                            <span className="ml-1 text-xs text-green-600 font-medium">← Good prospect</span>
                          )}
                        </div>
                      )}
                      {place.address && (
                        <p className="text-xs text-cream-500 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 flex-shrink-0" />
                          {place.address}
                        </p>
                      )}
                      {place.phone && (
                        <p className="text-xs text-cream-600 mt-1 flex items-center gap-1">
                          <Phone className="w-3 h-3 flex-shrink-0" />
                          {place.phone}
                        </p>
                      )}
                      {place.website && (
                        <a href={place.website} target="_blank" rel="noopener noreferrer"
                          className="text-xs text-cream-600 hover:text-cream-800 mt-1 flex items-center gap-1">
                          <Globe className="w-3 h-3 flex-shrink-0" />
                          {place.website.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
                        </a>
                      )}
                    </div>
                    <button
                      className="p-1.5 text-cream-400 hover:text-green-600 rounded ml-2 flex-shrink-0"
                      title="Add to leads"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
