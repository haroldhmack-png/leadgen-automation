'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Mail, Phone, Globe, Loader2, Sparkles,
  CheckCircle, Clock, ChevronRight, Zap, Copy, Check, Send,
  User, Building2, Tag, RefreshCw, Trash2
} from 'lucide-react'

const STAGES = ['discovery', 'enriched', 'outreach', 'engaged', 'converted', 'lost'] as const
const STATUS_COLORS: Record<string, string> = {
  discovered: 'bg-blue-100 text-blue-700',
  qualified: 'bg-yellow-100 text-yellow-700',
  enriched: 'bg-green-100 text-green-700',
  emailed: 'bg-purple-100 text-purple-700',
  replied: 'bg-emerald-100 text-emerald-700',
  booked: 'bg-teal-100 text-teal-700',
  disqualified: 'bg-red-100 text-red-700',
}

interface Lead {
  id: string
  firstName: string | null
  lastName: string | null
  email: string | null
  phone: string | null
  linkedinUrl: string | null
  jobTitle: string | null
  status: string
  pipelineStage: string
  apolloEnriched: boolean
  notes: string | null
  tags: string | null
  createdAt: string
  overallScore: number
  company: {
    name: string
    website: string | null
    industry: string | null
    description: string | null
    sourceType: string | null
    painPoints: string | null
    googleRating: number | null
    googleReviewCount: number | null
  }
  pipelineEvents: Array<{
    id: string
    fromStage: string | null
    toStage: string
    triggeredBy: string
    note: string | null
    createdAt: string
  }>
  campaignLeads: Array<{
    id: string
    status: string
    sentAt: string | null
    campaign: { name: string; id: string }
  }>
}

interface Copy {
  subject: string
  body1: string
  body2: string
  body3: string
}

function timeAgo(dateStr: string) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

export default function LeadDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [lead, setLead] = useState<Lead | null>(null)
  const [loading, setLoading] = useState(true)
  const [enriching, setEnriching] = useState(false)
  const [generatingCopy, setGeneratingCopy] = useState(false)
  const [copy, setCopy] = useState<Copy | null>(null)
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null)
  const [movingStage, setMovingStage] = useState(false)
  const [savingNotes, setSavingNotes] = useState(false)
  const [notes, setNotes] = useState('')
  const [activeTab, setActiveTab] = useState<'overview' | 'copy' | 'activity'>('overview')

  const fetchLead = useCallback(async () => {
    const res = await fetch(`/api/leads/${id}`)
    if (!res.ok) { router.push('/leads'); return }
    const data = await res.json()
    setLead(data.data)
    setNotes(data.data.notes ?? '')
    setLoading(false)
  }, [id, router])

  useEffect(() => { fetchLead() }, [fetchLead])

  const enrich = async () => {
    setEnriching(true)
    await fetch(`/api/leads/${id}/enrich`, { method: 'POST' })
    setTimeout(() => { setEnriching(false); fetchLead() }, 3000)
  }

  const generateCopy = async () => {
    setGeneratingCopy(true)
    try {
      const res = await fetch('/api/ai/generate-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: id }),
      })
      const data = await res.json()
      if (data.success) { setCopy(data.data); setActiveTab('copy') }
    } finally { setGeneratingCopy(false) }
  }

  const moveStage = async (stage: string) => {
    setMovingStage(true)
    await fetch(`/api/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pipelineStage: stage }),
    })
    setMovingStage(false)
    fetchLead()
  }

  const saveNotes = async () => {
    setSavingNotes(true)
    await fetch(`/api/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    })
    setSavingNotes(false)
  }

  const copyText = (text: string, idx: number) => {
    navigator.clipboard.writeText(text)
    setCopiedIdx(idx)
    setTimeout(() => setCopiedIdx(null), 2000)
  }

  const deleteLead = async () => {
    if (!confirm('Delete this lead? This cannot be undone.')) return
    await fetch(`/api/leads/${id}`, { method: 'DELETE' })
    router.push('/leads')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-cream-500" />
      </div>
    )
  }
  if (!lead) return null

  const painPoints: string[] = (() => {
    try { return lead.company.painPoints ? JSON.parse(lead.company.painPoints) : [] } catch { return [] }
  })()

  const tags: string[] = (() => {
    try { return lead.tags ? JSON.parse(lead.tags) : [] } catch { return [] }
  })()

  const currentStageIdx = STAGES.indexOf(lead.pipelineStage as typeof STAGES[number])
  const displayName = [lead.firstName, lead.lastName].filter(Boolean).join(' ') || lead.email || 'Unnamed Lead'

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <Link href="/leads" className="mt-1 p-1.5 text-cream-500 hover:text-cream-700 hover:bg-cream-200 rounded-lg transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-cream-900">{displayName}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${STATUS_COLORS[lead.status] ?? 'bg-gray-100 text-gray-700'}`}>
                {lead.status}
              </span>
              {lead.apolloEnriched && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 text-green-700">
                  <CheckCircle className="w-3 h-3" /> Apollo Enriched
                </span>
              )}
              <span className="text-xs text-cream-500">{lead.company.name}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={enrich}
            disabled={enriching || lead.apolloEnriched}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-cream-200 text-cream-700 rounded-lg hover:bg-cream-300 disabled:opacity-50 transition-colors"
          >
            {enriching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {enriching ? 'Enriching…' : lead.apolloEnriched ? 'Enriched' : 'Enrich'}
          </button>
          <button
            onClick={generateCopy}
            disabled={generatingCopy}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50 transition-colors"
          >
            {generatingCopy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {generatingCopy ? 'Generating…' : 'Generate Copy'}
          </button>
          <button
            onClick={deleteLead}
            className="p-2 text-cream-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Pipeline stage bar */}
      <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
        <p className="text-xs font-semibold text-cream-600 uppercase tracking-wider mb-3">Pipeline Stage</p>
        <div className="flex items-center gap-1">
          {STAGES.map((stage, i) => {
            const isActive = stage === lead.pipelineStage
            const isPast = i < currentStageIdx
            return (
              <button
                key={stage}
                onClick={() => !isActive && moveStage(stage)}
                disabled={movingStage || isActive}
                className={`flex-1 py-2 px-1 text-xs font-medium rounded-lg transition-all capitalize ${
                  isActive
                    ? 'bg-amber-500 text-white shadow-sm'
                    : isPast
                    ? 'bg-green-100 text-green-700 hover:bg-green-200'
                    : 'bg-cream-200 text-cream-600 hover:bg-cream-300'
                }`}
              >
                {stage}
              </button>
            )
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-cream-200">
        {(['overview', 'copy', 'activity'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? 'border-amber-500 text-amber-700'
                : 'border-transparent text-cream-500 hover:text-cream-800'
            }`}
          >
            {tab}
            {tab === 'copy' && copy && <span className="ml-1.5 text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">3</span>}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Contact info */}
          <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-cream-500" />
              <h2 className="text-sm font-semibold text-cream-900">Contact</h2>
            </div>
            <div className="space-y-3 text-sm">
              {lead.email && (
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-cream-400 flex-shrink-0" />
                  <a href={`mailto:${lead.email}`} className="text-cream-700 hover:text-cream-900 hover:underline">{lead.email}</a>
                </div>
              )}
              {lead.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-cream-400 flex-shrink-0" />
                  <a href={`tel:${lead.phone}`} className="text-cream-700">{lead.phone}</a>
                </div>
              )}
              {lead.linkedinUrl && (
                <div className="flex items-center gap-3">
                  <Globe className="w-4 h-4 text-cream-400 flex-shrink-0" />
                  <a href={lead.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-cream-700 hover:underline truncate">{lead.linkedinUrl}</a>
                </div>
              )}
              {lead.jobTitle && (
                <div className="flex items-center gap-3">
                  <Tag className="w-4 h-4 text-cream-400 flex-shrink-0" />
                  <span className="text-cream-700">{lead.jobTitle}</span>
                </div>
              )}
              {!lead.email && !lead.phone && !lead.linkedinUrl && (
                <p className="text-cream-400 text-xs">No contact details yet — enrich with Apollo to get email & phone</p>
              )}
            </div>
          </div>

          {/* Company info */}
          <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-4 h-4 text-cream-500" />
              <h2 className="text-sm font-semibold text-cream-900">Company</h2>
            </div>
            <div className="space-y-2 text-sm">
              <p className="font-medium text-cream-900">{lead.company.name}</p>
              {lead.company.industry && <p className="text-cream-600">{lead.company.industry}</p>}
              {lead.company.website && (
                <div className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-cream-400" />
                  <a href={lead.company.website} target="_blank" rel="noopener noreferrer" className="text-cream-600 hover:underline text-xs">{lead.company.website}</a>
                </div>
              )}
              {lead.company.description && (
                <p className="text-cream-500 text-xs line-clamp-3">{lead.company.description}</p>
              )}
              {lead.company.googleRating && (
                <p className="text-xs text-cream-500">
                  ⭐ {lead.company.googleRating} ({lead.company.googleReviewCount} reviews)
                </p>
              )}
              <p className="text-xs text-cream-400">Source: {lead.company.sourceType ?? 'manual'}</p>
            </div>
          </div>

          {/* Pain points */}
          {painPoints.length > 0 && (
            <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-cream-900 mb-3">Pain Points</h2>
              <div className="flex flex-wrap gap-2">
                {painPoints.map((pp, i) => (
                  <span key={i} className="px-2.5 py-1 text-xs bg-amber-100 text-amber-800 rounded-full">{pp}</span>
                ))}
              </div>
            </div>
          )}

          {/* Score */}
          <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-cream-900 mb-3">Lead Score</h2>
            <div className="flex items-center gap-4">
              <div className={`text-4xl font-bold ${lead.overallScore >= 70 ? 'text-green-600' : lead.overallScore >= 40 ? 'text-amber-600' : 'text-red-500'}`}>
                {lead.overallScore}
              </div>
              <div className="flex-1">
                <div className="w-full bg-cream-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${lead.overallScore >= 70 ? 'bg-green-500' : lead.overallScore >= 40 ? 'bg-amber-500' : 'bg-red-400'}`}
                    style={{ width: `${lead.overallScore}%` }}
                  />
                </div>
                <p className="text-xs text-cream-500 mt-1">
                  {lead.overallScore >= 70 ? 'High priority' : lead.overallScore >= 40 ? 'Medium priority' : 'Low priority'}
                </p>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="bg-cream-100 border border-cream-200 rounded-xl p-5 md:col-span-2">
            <h2 className="text-sm font-semibold text-cream-900 mb-3">Notes</h2>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={4}
              placeholder="Add notes about this lead..."
              className="w-full px-3 py-2 bg-cream-50 border border-cream-300 rounded-lg text-sm text-cream-900 placeholder-cream-400 focus:outline-none focus:border-amber-400 resize-none"
            />
            <div className="flex justify-end mt-2">
              <button
                onClick={saveNotes}
                disabled={savingNotes}
                className="flex items-center gap-2 px-3 py-1.5 text-sm bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800 disabled:opacity-50"
              >
                {savingNotes ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                {savingNotes ? 'Saving…' : 'Save Notes'}
              </button>
            </div>
          </div>

          {/* Campaigns */}
          {lead.campaignLeads.length > 0 && (
            <div className="bg-cream-100 border border-cream-200 rounded-xl p-5 md:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <Send className="w-4 h-4 text-cream-500" />
                <h2 className="text-sm font-semibold text-cream-900">Campaigns</h2>
              </div>
              <div className="space-y-2">
                {lead.campaignLeads.map((cl) => (
                  <div key={cl.id} className="flex items-center justify-between text-sm p-2 bg-cream-50 rounded-lg">
                    <Link href={`/outbound/campaigns/${cl.campaign.id}`} className="text-cream-700 hover:underline">{cl.campaign.name}</Link>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      cl.status === 'replied' ? 'bg-emerald-100 text-emerald-700' :
                      cl.status === 'opened' ? 'bg-blue-100 text-blue-700' :
                      cl.status === 'sent' ? 'bg-purple-100 text-purple-700' :
                      'bg-cream-200 text-cream-600'
                    }`}>{cl.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Copy tab */}
      {activeTab === 'copy' && (
        <div className="space-y-4">
          {!copy ? (
            <div className="bg-cream-100 border border-cream-200 rounded-xl p-12 text-center">
              <Sparkles className="w-8 h-8 text-cream-400 mx-auto mb-3" />
              <p className="text-cream-600 mb-4">Generate AI-powered outreach copy for this lead</p>
              <button
                onClick={generateCopy}
                disabled={generatingCopy}
                className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50"
              >
                {generatingCopy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {generatingCopy ? 'Generating copy…' : 'Generate Outreach Copy'}
              </button>
            </div>
          ) : (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Subject Line</span>
                  <button onClick={() => copyText(copy.subject, 0)} className="p-1 text-amber-600 hover:text-amber-800">
                    {copiedIdx === 0 ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <p className="text-sm font-medium text-amber-900">{copy.subject}</p>
              </div>
              {[copy.body1, copy.body2, copy.body3].map((body, i) => (
                <div key={i} className="bg-cream-100 border border-cream-200 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-cream-600 uppercase tracking-wider">
                      Variation {i + 1} — {['Problem-focused', 'Social proof', 'Value-first'][i]}
                    </span>
                    <button onClick={() => copyText(body, i + 1)} className="p-1 text-cream-500 hover:text-cream-700">
                      {copiedIdx === i + 1 ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-sm text-cream-800 whitespace-pre-wrap leading-relaxed">{body}</p>
                </div>
              ))}
              <button
                onClick={generateCopy}
                disabled={generatingCopy}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-cream-600 hover:text-cream-800"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingCopy ? 'animate-spin' : ''}`} />
                Regenerate
              </button>
            </>
          )}
        </div>
      )}

      {/* Activity tab */}
      {activeTab === 'activity' && (
        <div className="space-y-2">
          {lead.pipelineEvents.length === 0 ? (
            <div className="text-center py-10 text-cream-400 text-sm">No activity yet</div>
          ) : (
            lead.pipelineEvents.map((event) => (
              <div key={event.id} className="flex items-start gap-3 p-3 bg-cream-100 border border-cream-200 rounded-lg">
                <div className="mt-0.5 w-6 h-6 rounded-full bg-cream-200 flex items-center justify-center flex-shrink-0">
                  <ChevronRight className="w-3.5 h-3.5 text-cream-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-cream-800">
                    {event.fromStage
                      ? <><span className="text-cream-500">{event.fromStage}</span> → <span className="font-medium">{event.toStage}</span></>
                      : <span className="font-medium">Moved to {event.toStage}</span>
                    }
                  </p>
                  {event.note && <p className="text-xs text-cream-500 mt-0.5">{event.note}</p>}
                  <p className="text-xs text-cream-400 mt-0.5">{timeAgo(event.createdAt)} · by {event.triggeredBy}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
