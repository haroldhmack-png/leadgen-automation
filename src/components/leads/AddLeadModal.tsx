'use client'

import { useState } from 'react'
import { Plus, X, Loader2 } from 'lucide-react'

interface AddLeadModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function AddLeadModal({ isOpen, onClose, onSuccess }: AddLeadModalProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    jobTitle: '',
    companyName: '',
    companyDomain: '',
  })

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      if (!res.ok) throw new Error('Failed to add lead')

      onSuccess()
      onClose()
    } catch {
      setError('Failed to add lead')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-cream-50 rounded-xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-cream-900">Add Lead</h2>
          <button onClick={onClose} className="text-cream-500 hover:text-cream-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-cream-600 mb-1">First Name</label>
              <input
                value={form.firstName}
                onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))}
                className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-cream-600 mb-1">Last Name</label>
              <input
                value={form.lastName}
                onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))}
                className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-cream-600 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-cream-600 mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
              className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-cream-600 mb-1">Job Title</label>
            <input
              value={form.jobTitle}
              onChange={e => setForm(p => ({ ...p, jobTitle: e.target.value }))}
              className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-cream-600 mb-1">Company Name</label>
            <input
              value={form.companyName}
              onChange={e => setForm(p => ({ ...p, companyName: e.target.value }))}
              className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-cream-600 mb-1">Company Domain</label>
            <input
              value={form.companyDomain}
              onChange={e => setForm(p => ({ ...p, companyDomain: e.target.value }))}
              placeholder="example.com"
              className="w-full px-3 py-2 bg-cream-100 border border-cream-300 rounded-lg text-sm"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-cream-200 text-cream-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}