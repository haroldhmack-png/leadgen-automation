'use client'

import { useState } from 'react'
import { Plus, X, Loader2, Sparkles } from 'lucide-react'

interface Campaign {
  id: string; name: string; subject: string | null; status: string; totalLeads: number; emailsSent: number; openRate: number; replyRate: number; createdAt: Date | null
}

export function CampaignsClient({ campaigns: initialCampaigns }: { campaigns: Campaign[] }) {
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [autoFilling, setAutoFilling] = useState(false)
  const [form, setForm] = useState({ name: '', subject: '', body: '' })

  const autoFillWithAI = async () => {
    if (!form.name) return
    setAutoFilling(true)
    try {
      const res = await fetch('/api/agent/ai/generate-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignName: form.name }),
      })
      const data = await res.json()
      if (data.campaign) {
        setForm(prev => ({
          ...prev,
          subject: data.campaign.subject || prev.subject,
          body: data.campaign.body || prev.body,
        }))
      }
    } finally {
      setAutoFilling(false)
    }
  }

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        setShowModal(false)
        setForm({ name: '', subject: '', body: '' })
        window.location.reload()
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-cream-900">Outbound Campaigns</h1>
            <p className="text-cream-500">Manage your Instantly.ai email campaigns</p>
          </div>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800">
            <Plus className="w-4 h-4" /> New Campaign
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-cream-200">
                <th className="text-left px-4 py-3 text-sm font-medium text-cream-500">Campaign</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-cream-500">Status</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-cream-500">Leads</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-cream-500">Sent</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-cream-500">Open Rate</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-cream-500">Reply Rate</th>
              </tr>
            </thead>
            <tbody>
              {initialCampaigns.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-cream-500">No campaigns yet.</td></tr>
              ) : (
                initialCampaigns.map((campaign) => (
                  <tr key={campaign.id} className="border-b border-cream-200 hover:bg-cream-200/50">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-cream-900">{campaign.name}</p>
                      <p className="text-xs text-cream-500">{campaign.subject}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        campaign.status === 'active' ? 'bg-green-100 text-green-700' :
                        campaign.status === 'paused' ? 'bg-yellow-100 text-yellow-700' :
                        campaign.status === 'completed' ? 'bg-gray-100 text-gray-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>{campaign.status}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-cream-700">{campaign.totalLeads}</td>
                    <td className="px-4 py-3 text-sm text-cream-700">{campaign.emailsSent}</td>
                    <td className="px-4 py-3 text-sm text-cream-700">{campaign.openRate.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-sm text-cream-700">{campaign.replyRate.toFixed(1)}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-cream-50 rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-cream-900">New Campaign</h2>
              <button onClick={() => setShowModal(false)} className="text-cream-500 hover:text-cream-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs text-cream-600 mb-1">Campaign Name</label>
                  <button type="button" onClick={autoFillWithAI} disabled={autoFilling || !form.name} className="text-xs flex items-center gap-1 text-amber-600 hover:text-amber-700 disabled:opacity-50">
                    {autoFilling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    {autoFilling ? 'Generating...' : 'AI Auto-fill'}
                  </button>
                </div>
                <input value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm" required />
              </div>
              <div><label className="block text-xs text-cream-600 mb-1">Subject Line</label><input value={form.subject} onChange={e => setForm(p => ({...p, subject: e.target.value}))} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm" required /></div>
              <div><label className="block text-xs text-cream-600 mb-1">Email Body</label><textarea value={form.body} onChange={e => setForm(p => ({...p, body: e.target.value}))} rows={5} className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm" /></div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 bg-cream-200 text-cream-700 rounded-lg">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg disabled:opacity-50">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}