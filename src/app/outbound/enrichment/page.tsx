'use client'

import { useState, useEffect, useCallback } from 'react'
import { Zap, CheckCircle, Loader2, RefreshCw } from 'lucide-react'

interface Lead {
  id: string
  firstName: string | null
  lastName: string | null
  email: string | null
  jobTitle: string | null
  apolloEnriched: boolean
  company: { name: string; domain: string | null }
}

export default function EnrichmentPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [enrichingIds, setEnrichingIds] = useState<Set<string>>(new Set())
  const [enrichedIds, setEnrichedIds] = useState<Set<string>>(new Set())

  const loadLeads = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/leads?status=discovered&limit=50')
      const data = await res.json()
      setLeads((data.data ?? []).filter((l: Lead) => !l.apolloEnriched))
    } catch {
      /* silent */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadLeads() }, [loadLeads])

  const enrichLead = async (leadId: string) => {
    setEnrichingIds(prev => new Set(prev).add(leadId))
    try {
      const res = await fetch(`/api/leads/${leadId}/enrich`, { method: 'POST' })
      if (res.ok) {
        setEnrichedIds(prev => new Set(prev).add(leadId))
        // Remove from the list after a short delay
        setTimeout(() => {
          setLeads(prev => prev.filter(l => l.id !== leadId))
        }, 1500)
      }
    } catch {
      /* silent */
    } finally {
      setEnrichingIds(prev => {
        const next = new Set(prev)
        next.delete(leadId)
        return next
      })
    }
  }

  const enrichAll = async () => {
    const unenriched = leads.filter(l => !enrichedIds.has(l.id))
    for (const lead of unenriched) {
      await enrichLead(lead.id)
      await new Promise(r => setTimeout(r, 1200)) // respect rate limits
    }
  }

  const unenrichedCount = leads.filter(l => !enrichedIds.has(l.id)).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-cream-900">Enrichment</h1>
          <p className="text-cream-500">Enrich leads with contact details from Apollo.io</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={loadLeads}
            className="flex items-center gap-2 px-4 py-2 bg-cream-200 text-cream-700 rounded-lg hover:bg-cream-300 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          {unenrichedCount > 1 && (
            <button
              onClick={enrichAll}
              className="flex items-center gap-2 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800 transition-colors"
            >
              <Zap className="w-4 h-4" />
              Enrich All ({unenrichedCount})
            </button>
          )}
        </div>
      </div>

      <div className="bg-cream-100 border border-cream-200 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Zap className="w-5 h-5 text-cream-700" />
          <h2 className="text-lg font-semibold text-cream-900">Apollo.io Enrichment Queue</h2>
          <span className="px-2 py-0.5 text-xs bg-cream-200 text-cream-700 rounded-full">{unenrichedCount} pending</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-cream-500" />
          </div>
        ) : leads.length === 0 ? (
          <div className="text-center py-10">
            <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
            <p className="text-cream-500">All leads are enriched or no leads found.</p>
            <p className="text-sm text-cream-400 mt-1">Add leads via Prospector to populate this queue.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {leads.map((lead) => {
              const isEnriching = enrichingIds.has(lead.id)
              const isEnriched = enrichedIds.has(lead.id)
              return (
                <div key={lead.id} className={`flex items-center justify-between p-3 rounded-lg transition-colors ${isEnriched ? 'bg-green-50 border border-green-200' : 'bg-cream-50 border border-cream-200'}`}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-cream-900 truncate">
                      {[lead.firstName, lead.lastName].filter(Boolean).join(' ') || 'Unknown'}
                      <span className="ml-2 text-xs text-cream-500 font-normal">{lead.company.name}</span>
                    </p>
                    <p className="text-xs text-cream-500 mt-0.5">{lead.email ?? 'No email'} · {lead.jobTitle ?? 'No title'}</p>
                  </div>
                  <button
                    onClick={() => enrichLead(lead.id)}
                    disabled={isEnriching || isEnriched}
                    className={`ml-3 flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors flex-shrink-0 ${
                      isEnriched
                        ? 'bg-green-100 text-green-700 cursor-default'
                        : 'bg-cream-700 text-cream-50 hover:bg-cream-800 disabled:opacity-50'
                    }`}
                  >
                    {isEnriching
                      ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Enriching...</>
                      : isEnriched
                      ? <><CheckCircle className="w-3.5 h-3.5" /> Done</>
                      : <><Zap className="w-3.5 h-3.5" /> Enrich</>}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
