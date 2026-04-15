'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Search, Plus, Download, ChevronRight, Mail, Phone, X, Loader2, Sparkles, Zap, CheckSquare, Square } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface Lead {
  id: string
  firstName: string | null
  lastName: string | null
  email: string | null
  phone: string | null
  jobTitle: string | null
  status: string
  pipelineStage: string
  overallScore: number
  apolloEnriched: boolean
  company?: { name: string; sourceType: string | null }
}

interface Stats { total: number; discovered: number; qualified: number; enriched: number }

const STATUS_COLORS: Record<string, string> = {
  discovered: 'bg-blue-100 text-blue-700',
  qualified: 'bg-yellow-100 text-yellow-700',
  enriched: 'bg-green-100 text-green-700',
  emailed: 'bg-purple-100 text-purple-700',
  replied: 'bg-emerald-100 text-emerald-700',
  booked: 'bg-teal-100 text-teal-700',
  disqualified: 'bg-red-100 text-red-700',
}

export function LeadsClient({ leads: initialLeads, stats }: { leads: Lead[], stats: Stats }) {
  const router = useRouter()
  const [leads, setLeads] = useState<Lead[]>(initialLeads)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [autoFilling, setAutoFilling] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkEnriching, setBulkEnriching] = useState(false)
  const [bulkResult, setBulkResult] = useState<string | null>(null)
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', jobTitle: '',
    companyName: '', companyDomain: '',
  })

  // ── Filtered leads ─────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let result = leads
    if (statusFilter !== 'all') result = result.filter(l => l.status === statusFilter)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(l =>
        [l.firstName, l.lastName, l.email, l.jobTitle, l.company?.name]
          .some(v => v?.toLowerCase().includes(q))
      )
    }
    return result
  }, [leads, searchQuery, statusFilter])

  // ── Bulk selection ─────────────────────────────────────────────────
  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const s = new Set(prev)
      if (s.has(id)) { s.delete(id) } else { s.add(id) }
      return s
    })
  }

  const toggleAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(filtered.map(l => l.id)))
    }
  }

  const allSelected = filtered.length > 0 && selected.size === filtered.length

  // ── Bulk enrich ────────────────────────────────────────────────────
  const bulkEnrich = async () => {
    const leadIds = Array.from(selected).filter(id => !leads.find(l => l.id === id)?.apolloEnriched)
    if (leadIds.length === 0) { setBulkResult('All selected leads are already enriched'); return }
    setBulkEnriching(true)
    setBulkResult(null)
    try {
      const res = await fetch('/api/leads/bulk-enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadIds }),
      })
      const data = await res.json()
      if (data.success) {
        setBulkResult(`Queued ${data.enqueued} leads for Apollo enrichment — check back in a minute`)
        setSelected(new Set())
      }
    } catch {
      setBulkResult('Failed to enqueue enrichment')
    } finally {
      setBulkEnriching(false)
    }
  }

  // ── AI auto-fill ───────────────────────────────────────────────────
  const autoFillWithAI = async () => {
    if (!form.companyName) return
    setAutoFilling(true)
    try {
      const res = await fetch('/api/agent/ai/complete-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: form.companyName }),
      })
      const data = await res.json()
      if (data.profile) {
        setForm(prev => ({
          ...prev,
          firstName: data.profile.firstName || prev.firstName,
          lastName: data.profile.lastName || prev.lastName,
          jobTitle: data.profile.jobTitle || prev.jobTitle,
          email: data.profile.email || prev.email,
          phone: data.profile.phone || prev.phone,
        }))
      }
    } finally { setAutoFilling(false) }
  }

  // ── Add lead ───────────────────────────────────────────────────────
  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        const data = await res.json()
        setLeads(prev => [data.data, ...prev])
        setShowModal(false)
        setForm({ firstName: '', lastName: '', email: '', phone: '', jobTitle: '', companyName: '', companyDomain: '' })
        router.refresh()
      }
    } finally { setSaving(false) }
  }

  return (
    <>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-cream-900">Lead Hub</h1>
            <p className="text-cream-500">Discover, qualify, enrich and send leads to campaigns</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-3 py-2 text-sm bg-cream-200 text-cream-700 rounded-lg hover:bg-cream-300">
              <Download className="w-4 h-4" /> Export
            </button>
            <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-3 py-2 text-sm bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800">
              <Plus className="w-4 h-4" /> Add Lead
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total', value: stats.total, color: 'border-l-cream-700' },
            { label: 'Discovered', value: stats.discovered, color: 'border-l-blue-400' },
            { label: 'Qualified', value: stats.qualified, color: 'border-l-yellow-400' },
            { label: 'Enriched', value: stats.enriched, color: 'border-l-green-500' },
          ].map(s => (
            <div key={s.label} className={`bg-cream-100 border border-cream-200 border-l-4 ${s.color} rounded-xl p-4`}>
              <p className="text-xs text-cream-500 uppercase tracking-wide">{s.label}</p>
              <p className="text-2xl font-bold text-cream-900 mt-1">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Bulk action bar */}
        {selected.size > 0 && (
          <div className="bg-[#2C1A08] rounded-xl px-4 py-3 flex items-center gap-3">
            <span className="text-sm text-[#c9a87a]">
              <span className="font-semibold text-white">{selected.size}</span> leads selected
            </span>
            <div className="flex-1" />
            <button
              onClick={bulkEnrich}
              disabled={bulkEnriching}
              className="flex items-center gap-2 px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-sm rounded-lg disabled:opacity-50 transition-colors"
            >
              {bulkEnriching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
              Enrich with Apollo
            </button>
            <button onClick={() => setSelected(new Set())} className="text-[#9b7050] hover:text-white text-sm">
              Clear
            </button>
          </div>
        )}

        {bulkResult && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
            {bulkResult}
            <button onClick={() => setBulkResult(null)} className="ml-3 text-green-500 hover:text-green-700"><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        {/* Table */}
        <div className="bg-cream-100 border border-cream-200 rounded-xl overflow-hidden">
          {/* Toolbar */}
          <div className="flex items-center gap-3 p-4 border-b border-cream-200">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-cream-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Search leads…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-sm text-cream-900 placeholder-cream-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-sm text-cream-900 focus:outline-none focus:border-amber-400"
            >
              <option value="all">All statuses</option>
              <option value="discovered">Discovered</option>
              <option value="qualified">Qualified</option>
              <option value="enriched">Enriched</option>
              <option value="emailed">Emailed</option>
              <option value="replied">Replied</option>
              <option value="booked">Booked</option>
            </select>
            <span className="text-xs text-cream-500 ml-auto">{filtered.length} leads</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-cream-200 bg-cream-50">
                  <th className="px-4 py-3 w-10">
                    <button onClick={toggleAll} className="text-cream-400 hover:text-cream-700">
                      {allSelected ? <CheckSquare className="w-4 h-4 text-amber-500" /> : <Square className="w-4 h-4" />}
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-cream-500 uppercase tracking-wide">Lead</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-cream-500 uppercase tracking-wide">Company</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-cream-500 uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-cream-500 uppercase tracking-wide">Stage</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-cream-500 uppercase tracking-wide">Score</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-cream-500 uppercase tracking-wide">Source</th>
                  <th className="px-4 py-3 w-24"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-cream-400 text-sm">
                      {leads.length === 0
                        ? 'No leads yet — scrape Reddit or Google Maps to discover leads'
                        : 'No leads match your search'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((lead) => {
                    const isSelected = selected.has(lead.id)
                    const displayName = [lead.firstName, lead.lastName].filter(Boolean).join(' ') || lead.email || '—'
                    return (
                      <tr
                        key={lead.id}
                        className={`border-b border-cream-200 cursor-pointer transition-colors ${
                          isSelected ? 'bg-amber-50' : 'hover:bg-cream-200/40'
                        }`}
                        onClick={() => router.push(`/leads/${lead.id}`)}
                      >
                        <td className="px-4 py-3 w-10" onClick={e => { e.stopPropagation(); toggleSelect(lead.id) }}>
                          <button className="text-cream-400 hover:text-amber-500">
                            {isSelected ? <CheckSquare className="w-4 h-4 text-amber-500" /> : <Square className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-cream-900">{displayName}</p>
                          <p className="text-xs text-cream-500">{lead.jobTitle || lead.email || '—'}</p>
                        </td>
                        <td className="px-4 py-3 text-sm text-cream-700">{lead.company?.name || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${STATUS_COLORS[lead.status] ?? 'bg-gray-100 text-gray-700'}`}>
                            {lead.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-cream-600 capitalize">{lead.pipelineStage}</td>
                        <td className="px-4 py-3">
                          <span className={`text-sm font-semibold ${
                            lead.overallScore >= 70 ? 'text-green-600' :
                            lead.overallScore >= 40 ? 'text-amber-600' : 'text-red-400'
                          }`}>{lead.overallScore}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-cream-400 capitalize">{lead.company?.sourceType?.replace('_', ' ') || '—'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                            {lead.email && (
                              <a href={`mailto:${lead.email}`} className="p-1 text-cream-400 hover:text-cream-700 rounded">
                                <Mail className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {lead.phone && (
                              <a href={`tel:${lead.phone}`} className="p-1 text-cream-400 hover:text-cream-700 rounded">
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <Link href={`/leads/${lead.id}`} className="p-1 text-cream-400 hover:text-cream-700 rounded">
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Lead Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-cream-50 rounded-xl p-6 w-full max-w-md shadow-cream-lg">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-cream-900">Add Lead</h2>
              <button onClick={() => setShowModal(false)} className="text-cream-400 hover:text-cream-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddLead} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-cream-600 mb-1">First Name</label>
                  <input value={form.firstName} onChange={e => setForm(p => ({...p, firstName: e.target.value}))} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-amber-400" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-cream-600 mb-1">Last Name</label>
                  <input value={form.lastName} onChange={e => setForm(p => ({...p, lastName: e.target.value}))} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-amber-400" required />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-cream-600 mb-1">Email</label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-amber-400" required />
              </div>
              <div>
                <label className="block text-xs font-medium text-cream-600 mb-1">Phone</label>
                <input value={form.phone} onChange={e => setForm(p => ({...p, phone: e.target.value}))} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-amber-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-cream-600 mb-1">Job Title</label>
                <input value={form.jobTitle} onChange={e => setForm(p => ({...p, jobTitle: e.target.value}))} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-amber-400" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-cream-600">Company Name</label>
                  <button type="button" onClick={autoFillWithAI} disabled={autoFilling || !form.companyName}
                    className="flex items-center gap-1 text-xs text-amber-600 hover:text-amber-700 disabled:opacity-40">
                    {autoFilling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    {autoFilling ? 'Filling…' : 'AI Auto-fill'}
                  </button>
                </div>
                <input value={form.companyName} onChange={e => setForm(p => ({...p, companyName: e.target.value}))} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-amber-400" required />
              </div>
              <div>
                <label className="block text-xs font-medium text-cream-600 mb-1">Company Domain</label>
                <input value={form.companyDomain} onChange={e => setForm(p => ({...p, companyDomain: e.target.value}))} placeholder="example.com" className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-amber-400" />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 bg-cream-200 text-cream-700 rounded-lg text-sm hover:bg-cream-300">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg text-sm hover:bg-cream-800 disabled:opacity-50 flex items-center justify-center gap-2">
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  {saving ? 'Adding…' : 'Add Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
