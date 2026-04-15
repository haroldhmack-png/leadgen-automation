'use client'

import { useState } from 'react'
import { Globe, Loader2, Mail, Phone, MapPin, Tag, ExternalLink } from 'lucide-react'

interface WebsiteData {
  title: string
  description?: string
  keywords?: string[]
  phones?: string[]
  emails?: string[]
  addresses?: string[]
  services?: string[]
}

interface ScrapeResult {
  success: boolean
  data: WebsiteData | null
  companyId: string | null
  jobId: string
  error?: string
}

export default function WebsiteProspectorPage() {
  const [url, setUrl] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<ScrapeResult | null>(null)
  const [error, setError] = useState('')

  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!url) return
    setIsLoading(true)
    setError('')
    setResult(null)

    try {
      const res = await fetch('/api/scraping/website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Failed to scrape website')
      } else {
        setResult(data)
      }
    } catch {
      setError('Network error — check if the app server is running')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-cream-900">Website Prospector</h1>
        <p className="text-cream-500">Scrape company websites to extract contact info, services, and pain points</p>
      </div>

      <div className="bg-cream-100 border border-cream-200 rounded-xl p-6">
        <form onSubmit={handleScrape} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-cream-700 mb-1">Company Website URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-cream-600"
              required
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800 disabled:opacity-50 font-medium flex items-center justify-center gap-2 transition-colors"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            {isLoading ? 'Scraping...' : 'Scrape Website'}
          </button>
        </form>
      </div>

      {result && result.success && result.data && (
        <div className="space-y-4">
          {/* Company Header */}
          <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-cream-900">{result.data.title}</h2>
                {result.data.description && (
                  <p className="text-sm text-cream-600 mt-1 max-w-2xl">{result.data.description}</p>
                )}
              </div>
              <div className="flex gap-2">
                <a href={url} target="_blank" rel="noopener noreferrer"
                  className="p-2 text-cream-500 hover:text-cream-700 border border-cream-300 rounded-lg">
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
            {result.companyId && (
              <p className="mt-3 text-xs text-green-600">✓ Saved to Lead Hub as company</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Contact Info */}
            <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-cream-800 mb-3">Contact Information</h3>
              <div className="space-y-2">
                {result.data.emails?.map((email, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <Mail className="w-4 h-4 text-cream-500 flex-shrink-0" />
                    <a href={`mailto:${email}`} className="text-cream-700 hover:text-cream-900">{email}</a>
                  </div>
                ))}
                {result.data.phones?.map((phone, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-cream-500 flex-shrink-0" />
                    <span className="text-cream-700">{phone}</span>
                  </div>
                ))}
                {result.data.addresses?.map((addr, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-cream-500 flex-shrink-0 mt-0.5" />
                    <span className="text-cream-700">{addr}</span>
                  </div>
                ))}
                {!result.data.emails?.length && !result.data.phones?.length && !result.data.addresses?.length && (
                  <p className="text-sm text-cream-400">No contact info found on this page</p>
                )}
              </div>
            </div>

            {/* Services */}
            <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-cream-800 mb-3">Services Detected</h3>
              {result.data.services && result.data.services.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {result.data.services.map((svc, i) => (
                    <span key={i} className="inline-flex px-2.5 py-1 text-xs bg-cream-200 text-cream-700 rounded-full">{svc}</span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-cream-400">No services detected</p>
              )}
            </div>

            {/* Keywords / Pain Points */}
            <div className="bg-cream-100 border border-cream-200 rounded-xl p-5 md:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <Tag className="w-4 h-4 text-cream-500" />
                <h3 className="text-sm font-semibold text-cream-800">Keywords &amp; Signals</h3>
              </div>
              {result.data.keywords && result.data.keywords.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {result.data.keywords.map((kw, i) => (
                    <span key={i} className="inline-flex px-2.5 py-1 text-xs bg-amber-100 text-amber-700 rounded-full">{kw}</span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-cream-400">No keywords extracted</p>
              )}
            </div>
          </div>
        </div>
      )}

      {result && !result.success && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <p className="text-sm text-red-700">Could not extract data from this website. The site may block automated requests or require JavaScript rendering.</p>
        </div>
      )}
    </div>
  )
}
