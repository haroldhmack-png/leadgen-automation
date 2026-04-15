'use client'

import { useState, useEffect, useCallback } from 'react'
import { CheckCircle, XCircle, Loader2, RefreshCw, Save, Eye, EyeOff, Unlock, Check, Zap, ArrowRight } from 'lucide-react'
import Link from 'next/link'

interface ApiStatus {
  openrouter: boolean
  apollo: boolean
  instantly: boolean
  linkedinClientId: boolean
  linkedinAccessToken: boolean
  googleAdsDeveloperToken: boolean
  googleAdsCustomerId: boolean
  agentApiKey: boolean
  inngest: boolean
}

interface AppSettings {
  agencyName?: string
  agencyServices?: string
  agencyEmail?: string
  // Automation profile
  automation_subreddits?: string
  automation_keywords?: string
  automation_timeframe?: string
  automation_min_score?: string
  automation_campaign_name?: string
  automation_gmaps_city?: string
  automation_gmaps_category?: string
}

interface KeyConfig {
  value: string
  source: 'env' | 'db' | 'none'
}

const API_KEYS: Array<{
  key: keyof ApiStatus
  label: string
  envVar: string
  description: string
  docUrl?: string
}> = [
  { key: 'openrouter', label: 'OpenRouter', envVar: 'OPENROUTER_API_KEY', description: 'AI for minimax-2.7', docUrl: 'https://openrouter.ai/keys' },
  { key: 'apollo', label: 'Apollo.io', envVar: 'APOLLO_API_KEY', description: 'Lead enrichment', docUrl: 'https://app.apollo.io/#/settings/integrations/api' },
  { key: 'instantly', label: 'Instantly.ai', envVar: 'INSTANTLY_API_KEY', description: 'Email campaigns', docUrl: 'https://app.instantly.ai/app/settings/integrations' },
  { key: 'linkedinClientId', label: 'LinkedIn Client ID', envVar: 'LINKEDIN_CLIENT_ID', description: 'LinkedIn Ads', docUrl: 'https://www.linkedin.com/developers/apps' },
  { key: 'linkedinAccessToken', label: 'LinkedIn Access Token', envVar: 'LINKEDIN_ACCESS_TOKEN', description: 'LinkedIn OAuth', docUrl: 'https://www.linkedin.com/developers/apps' },
  { key: 'googleAdsDeveloperToken', label: 'Google Developer Token', envVar: 'GOOGLE_ADS_DEVELOPER_TOKEN', description: 'Google Ads API', docUrl: 'https://developers.google.com/google-ads/api/docs/first-call/dev-token' },
  { key: 'googleAdsCustomerId', label: 'Google Customer ID', envVar: 'GOOGLE_ADS_CUSTOMER_ID', description: 'Google Ads account', docUrl: 'https://ads.google.com' },
  { key: 'agentApiKey', label: 'Agent API Key', envVar: 'AGENT_API_KEY', description: 'Agent control', docUrl: '' },
  { key: 'inngest', label: 'Inngest', envVar: 'INNGEST_EVENT_KEY', description: 'Background jobs', docUrl: 'https://app.inngest.com/sign-up' },
]

export default function SettingsPage() {
  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(null)
  const [appSettings, setAppSettings] = useState<AppSettings>({})
  const [keyValues, setKeyValues] = useState<Record<string, KeyConfig>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({})
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const loadSettings = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/settings')
      const data = await res.json()
      setApiStatus(data.apiStatus)
      setAppSettings(data.appSettings ?? {})
      setKeyValues(data.fullConfig ?? {})
    } catch { /* silent */ } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadSettings() }, [loadSettings])

  const saveAppSettings = async () => {
    setSaving(true)
    try {
      await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appSettings),
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch { /* silent */ } finally { setSaving(false) }
  }

  const saveKey = async (envVar: string, value: string) => {
    setSaving(true)
    try {
      await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [envVar]: value }),
      })
      setEditingKey(null)
      loadSettings()
    } catch { /* silent */ } finally { setSaving(false) }
  }

  const startEdit = (envVar: string, currentValue: string) => {
    setEditingKey(envVar)
    setEditValue(currentValue.replace('****', ''))
  }

  const cancelEdit = () => {
    setEditingKey(null)
    setEditValue('')
  }

  const toggleShow = (key: string) => setShowKeys(p => ({ ...p, [key]: !p[key] }))

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-cream-500" />
      </div>
    )
  }

  const hasKeys = apiStatus ? Object.values(apiStatus).filter(Boolean).length : 0
  const totalKeys = apiStatus ? Object.keys(apiStatus).length : 0

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-cream-900">Settings</h1>
        <p className="text-cream-500">Configure API credentials and app settings</p>
      </div>

      {/* API Keys */}
      <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-cream-900">API Keys</h2>
          <div className="flex items-center gap-3">
            <span className="text-sm text-cream-600">{hasKeys}/{totalKeys} configured</span>
            <button onClick={loadSettings} className="p-1.5 text-cream-500 hover:text-cream-700 rounded">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {API_KEYS.map((item) => {
            const keyConfig = keyValues[item.envVar]
            const isSet = apiStatus?.[item.key] ?? false
            const isEditing = editingKey === item.envVar

            return (
              <div key={item.key} className={`p-3 rounded-lg border ${isSet ? 'bg-green-50 border-green-200' : 'bg-cream-50 border-cream-200'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5">
                      {isSet ? <CheckCircle className="w-4 h-4 text-green-600" /> : <XCircle className="w-4 h-4 text-red-400" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-cream-900">{item.label}</span>
                        {keyConfig?.source === 'db' && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">DB</span>}
                        {keyConfig?.source === 'env' && <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">ENV</span>}
                      </div>
                      <p className="text-xs text-cream-500 mt-0.5">{item.description}</p>
                    </div>
                  </div>

                  {!isEditing && (
                    <button
                      onClick={() => startEdit(item.envVar, keyConfig?.value || '')}
                      className="flex items-center gap-1 px-2 py-1 text-xs bg-cream-200 text-cream-700 rounded hover:bg-cream-300"
                    >
                      <Unlock className="w-3 h-3" />
                      {isSet ? 'Update' : 'Add'}
                    </button>
                  )}
                </div>

                {isEditing && (
                  <div className="mt-2 flex gap-2">
                    <input
                      type={showKeys[item.envVar] ? 'text' : 'password'}
                      value={editValue}
                      onChange={e => setEditValue(e.target.value)}
                      placeholder="Enter API key value"
                      className="flex-1 px-3 py-2 text-sm bg-cream-200 border border-cream-300 rounded text-cream-900"
                      autoFocus
                    />
                    <button onClick={() => toggleShow(item.envVar)} className="p-2 text-cream-500">
                      {showKeys[item.envVar] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button onClick={() => saveKey(item.envVar, editValue)} disabled={saving} className="px-3 py-2 text-sm bg-cream-700 text-cream-50 rounded hover:bg-cream-800">
                      <Save className="w-4 h-4" />
                    </button>
                    <button onClick={cancelEdit} className="px-3 py-2 text-sm bg-cream-200 text-cream-700 rounded hover:bg-cream-300">
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Agency Settings */}
      <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-cream-900 mb-2">Agency Settings</h2>
        <p className="text-sm text-cream-500 mb-4">Used by AI for personalized outreach copy</p>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-cream-700 mb-1">Agency Name</label>
            <input
              type="text"
              value={appSettings.agencyName ?? ''}
              onChange={e => setAppSettings(p => ({ ...p, agencyName: e.target.value }))}
              placeholder="Nova Lead Gen Agency"
              className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-cream-700 mb-1">Services</label>
            <textarea
              rows={3}
              value={appSettings.agencyServices ?? ''}
              onChange={e => setAppSettings(p => ({ ...p, agencyServices: e.target.value }))}
              placeholder="Lead generation, paid ads, outbound email..."
              className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-cream-700 mb-1">Email</label>
            <input
              type="email"
              value={appSettings.agencyEmail ?? ''}
              onChange={e => setAppSettings(p => ({ ...p, agencyEmail: e.target.value }))}
              placeholder="hello@youragency.com"
              className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900"
            />
          </div>
          <button onClick={saveAppSettings} disabled={saving} className="flex items-center gap-2 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Saved!' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Automation Profile */}
      <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
        <div className="flex items-start justify-between mb-1">
          <div>
            <h2 className="text-lg font-semibold text-cream-900">Automation Profile</h2>
            <p className="text-sm text-cream-500 mb-4">
              Saved here, used by the <strong>Automation</strong> page — run the full pipeline with one click.
            </p>
          </div>
          <Link
            href="/automation"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-lg transition-colors flex-shrink-0 ml-4"
          >
            <Zap className="w-3.5 h-3.5" />
            Run Automation
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-4">
          {/* Reddit targeting */}
          <div className="border border-cream-300 rounded-lg p-4 space-y-3">
            <p className="text-xs font-semibold text-cream-700 uppercase tracking-wider">Reddit Prospecting</p>
            <div>
              <label className="block text-sm font-medium text-cream-700 mb-1">
                Target Subreddits <span className="text-cream-400 font-normal">(comma-separated)</span>
              </label>
              <input
                type="text"
                value={appSettings.automation_subreddits ?? ''}
                onChange={e => setAppSettings(p => ({ ...p, automation_subreddits: e.target.value }))}
                placeholder="smallbusiness, entrepreneur, marketing, startups"
                className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-amber-400 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-cream-700 mb-1">
                Search Keywords <span className="text-cream-400 font-normal">(comma-separated)</span>
              </label>
              <input
                type="text"
                value={appSettings.automation_keywords ?? ''}
                onChange={e => setAppSettings(p => ({ ...p, automation_keywords: e.target.value }))}
                placeholder="need marketing help, looking for agency, struggling with leads"
                className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-amber-400 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-cream-700 mb-1">Timeframe</label>
                <select
                  value={appSettings.automation_timeframe ?? 'month'}
                  onChange={e => setAppSettings(p => ({ ...p, automation_timeframe: e.target.value }))}
                  className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 focus:outline-none focus:border-amber-400 text-sm"
                >
                  <option value="day">Past day</option>
                  <option value="week">Past week</option>
                  <option value="month">Past month</option>
                  <option value="year">Past year</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-cream-700 mb-1">
                  Min AI Score to Convert <span className="text-cream-400 font-normal">(0–100)</span>
                </label>
                <input
                  type="number"
                  min={0} max={100}
                  value={appSettings.automation_min_score ?? '60'}
                  onChange={e => setAppSettings(p => ({ ...p, automation_min_score: e.target.value }))}
                  className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 focus:outline-none focus:border-amber-400 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Google Maps targeting */}
          <div className="border border-cream-300 rounded-lg p-4 space-y-3">
            <p className="text-xs font-semibold text-cream-700 uppercase tracking-wider">Google Maps Prospecting <span className="font-normal text-cream-400 normal-case">(optional)</span></p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-cream-700 mb-1">Business Category</label>
                <input
                  type="text"
                  value={appSettings.automation_gmaps_category ?? ''}
                  onChange={e => setAppSettings(p => ({ ...p, automation_gmaps_category: e.target.value }))}
                  placeholder="dental clinic"
                  className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-amber-400 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-cream-700 mb-1">City</label>
                <input
                  type="text"
                  value={appSettings.automation_gmaps_city ?? ''}
                  onChange={e => setAppSettings(p => ({ ...p, automation_gmaps_city: e.target.value }))}
                  placeholder="Austin, TX"
                  className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-amber-400 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Outreach */}
          <div className="border border-cream-300 rounded-lg p-4">
            <p className="text-xs font-semibold text-cream-700 uppercase tracking-wider mb-3">Outreach Campaign <span className="font-normal text-cream-400 normal-case">(optional — auto-creates in Instantly)</span></p>
            <div>
              <label className="block text-sm font-medium text-cream-700 mb-1">Campaign Name</label>
              <input
                type="text"
                value={appSettings.automation_campaign_name ?? ''}
                onChange={e => setAppSettings(p => ({ ...p, automation_campaign_name: e.target.value }))}
                placeholder="Auto Outreach — April 2026"
                className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-amber-400 text-sm"
              />
              <p className="text-xs text-cream-400 mt-1">If set, enriched leads will be added to this Instantly campaign automatically.</p>
            </div>
          </div>

          <button onClick={saveAppSettings} disabled={saving} className="flex items-center gap-2 px-4 py-2 bg-cream-700 text-cream-50 rounded-lg hover:bg-cream-800 text-sm">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Saved!' : 'Save Automation Profile'}
          </button>
        </div>
      </div>
    </div>
  )
}