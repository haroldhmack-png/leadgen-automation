'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import {
  Zap, Settings, CheckCircle, XCircle, Loader2, Clock,
  MessageSquare, Search, Users, Star, Send, ChevronRight,
  RefreshCw, AlertCircle
} from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────

interface AutomationConfig {
  agencyName: string
  agencyServices: string
  automation_subreddits: string
  automation_keywords: string
  automation_timeframe: string
  automation_min_score: string
  automation_campaign_name: string
  automation_gmaps_city: string
  automation_gmaps_category: string
}

type StepStatus = 'idle' | 'running' | 'done' | 'skipped' | 'error'

interface Step {
  id: string
  label: string
  detail: string
  icon: React.ElementType
  status: StepStatus
  result?: string
  count?: number
}

interface RunState {
  running: boolean
  done: boolean
  error: string | null
  logs: string[]
  totalLeads: number
  convertedLeads: number
  enrichedLeads: number
  campaignId: string | null
}

// ── Helpers ──────────────────────────────────────────────────────────

function statusIcon(status: StepStatus) {
  if (status === 'running') return <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
  if (status === 'done') return <CheckCircle className="w-4 h-4 text-green-500" />
  if (status === 'error') return <XCircle className="w-4 h-4 text-red-400" />
  if (status === 'skipped') return <Clock className="w-4 h-4 text-cream-400" />
  return <div className="w-4 h-4 rounded-full border-2 border-cream-300" />
}

// ── Component ────────────────────────────────────────────────────────

export default function AutomationPage() {
  const [config, setConfig] = useState<AutomationConfig | null>(null)
  const [loadingConfig, setLoadingConfig] = useState(true)
  const [steps, setSteps] = useState<Step[]>(buildSteps())
  const [run, setRun] = useState<RunState>({
    running: false, done: false, error: null,
    logs: [], totalLeads: 0, convertedLeads: 0, enrichedLeads: 0, campaignId: null,
  })
  const logsEndRef = useRef<HTMLDivElement>(null)

  // ── Load config ────────────────────────────────────────────────────
  const loadConfig = useCallback(async () => {
    setLoadingConfig(true)
    try {
      const res = await fetch('/api/settings')
      const data = await res.json()
      const s = data.appSettings ?? {}
      setConfig({
        agencyName: s.agencyName ?? '',
        agencyServices: s.agencyServices ?? '',
        automation_subreddits: s.automation_subreddits ?? '',
        automation_keywords: s.automation_keywords ?? '',
        automation_timeframe: s.automation_timeframe ?? 'month',
        automation_min_score: s.automation_min_score ?? '60',
        automation_campaign_name: s.automation_campaign_name ?? '',
        automation_gmaps_city: s.automation_gmaps_city ?? '',
        automation_gmaps_category: s.automation_gmaps_category ?? '',
      })
    } finally { setLoadingConfig(false) }
  }, [])

  useEffect(() => { loadConfig() }, [loadConfig])
  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [run.logs])

  // ── Helpers ────────────────────────────────────────────────────────
  const setStepStatus = (id: string, status: StepStatus, result?: string, count?: number) => {
    setSteps(prev => prev.map(s => s.id === id ? { ...s, status, result, count } : s))
  }

  const log = (msg: string) => {
    setRun(prev => ({ ...prev, logs: [...prev.logs, `[${new Date().toLocaleTimeString()}] ${msg}`] }))
  }

  // ── Main automation runner ─────────────────────────────────────────
  const runAutomation = async () => {
    if (!config) return
    setSteps(buildSteps())
    setRun({ running: true, done: false, error: null, logs: [], totalLeads: 0, convertedLeads: 0, enrichedLeads: 0, campaignId: null })

    const minScore = parseInt(config.automation_min_score || '60', 10)
    const subreddits = config.automation_subreddits.split(',').map(s => s.trim()).filter(Boolean)
    const keywords = config.automation_keywords.split(',').map(s => s.trim()).filter(Boolean)
    const allPostIds: string[] = []
    let convertedCount = 0
    let enrichedCount = 0
    let campaignId: string | null = null

    try {
      // ── STEP 1: Reddit scrape ────────────────────────────────────────
      if (subreddits.length > 0 && keywords.length > 0) {
        setStepStatus('reddit', 'running')
        log(`Scraping ${subreddits.length} subreddit(s) with ${keywords.length} keyword(s)…`)

        for (const subreddit of subreddits) {
          for (const keyword of keywords) {
            try {
              log(`  → r/${subreddit} — "${keyword}"`)
              const res = await fetch('/api/scraping/reddit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subreddit, query: keyword, limit: 25, timeframe: config.automation_timeframe }),
              })
              const data = await res.json()
              if (data.success && data.jobId) {
                const postsRes = await fetch(`/api/scraping/reddit?jobId=${data.jobId}`)
                const postsData = await postsRes.json()
                const posts: Array<{ id: string }> = postsData.data ?? []
                posts.forEach(p => { if (!allPostIds.includes(p.id)) allPostIds.push(p.id) })
                log(`  ✓ Found ${posts.length} posts from r/${subreddit}`)
              } else if (data.error) {
                log(`  ⚠ ${data.error}`)
              }
            } catch { log(`  ✗ Failed scraping r/${subreddit} — "${keyword}"`) }
          }
        }
        setStepStatus('reddit', 'done', `${allPostIds.length} posts saved`, allPostIds.length)
        log(`Reddit scrape complete — ${allPostIds.length} unique posts`)
      } else {
        setStepStatus('reddit', 'skipped', 'No subreddits or keywords configured')
        log('Reddit step skipped — configure subreddits & keywords in Settings')
      }

      // ── STEP 2: Google Maps scrape ───────────────────────────────────
      if (config.automation_gmaps_category && config.automation_gmaps_city) {
        setStepStatus('gmaps', 'running')
        const [city, state] = config.automation_gmaps_city.split(',').map(s => s.trim())
        log(`Scraping Google Maps: "${config.automation_gmaps_category}" in ${city}…`)
        try {
          const res = await fetch('/api/scraping/google-maps', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: config.automation_gmaps_category, city, state: state ?? '' }),
          })
          const data = await res.json()
          const found = data.data?.length ?? 0
          setStepStatus('gmaps', 'done', `${found} businesses found`, found)
          log(`Google Maps complete — ${found} businesses saved`)
        } catch {
          setStepStatus('gmaps', 'error', 'Scrape failed')
          log('✗ Google Maps scrape failed')
        }
      } else {
        setStepStatus('gmaps', 'skipped', 'No location configured')
        log('Google Maps step skipped — configure category & city in Settings')
      }

      // ── STEP 3: AI Analysis ──────────────────────────────────────────
      if (allPostIds.length > 0) {
        setStepStatus('analyze', 'running')
        log(`Analyzing ${allPostIds.length} Reddit posts with AI…`)
        let analyzed = 0
        const batchSize = 5

        for (let i = 0; i < allPostIds.length; i += batchSize) {
          const batch = allPostIds.slice(i, i + batchSize)
          try {
            await fetch('/api/reddit-posts/analyze', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ postIds: batch }),
            })
            analyzed += batch.length
            log(`  AI analysis: ${analyzed}/${allPostIds.length} posts done`)
          } catch { log(`  ✗ Batch ${i / batchSize + 1} analysis failed`) }
        }
        setStepStatus('analyze', 'done', `${analyzed} posts analyzed`, analyzed)
        log(`AI analysis complete`)
      } else {
        setStepStatus('analyze', 'skipped', 'No posts to analyze')
      }

      // ── STEP 4: Convert high-score posts to leads ────────────────────
      if (allPostIds.length > 0) {
        setStepStatus('convert', 'running')
        log(`Fetching post scores from DB (min ≥ ${minScore})…`)

        // Batch-fetch scores from browser-safe route (IDs chunked to avoid long URLs)
        const highScoreIds: string[] = []
        const chunkSize = 50
        for (let i = 0; i < allPostIds.length; i += chunkSize) {
          const chunk = allPostIds.slice(i, i + chunkSize)
          try {
            const scoresRes = await fetch(`/api/reddit-posts?ids=${chunk.join(',')}`)
            const scoresData = await scoresRes.json()
            const eligible: Array<{ id: string; opportunityScore: number }> = (scoresData.data ?? [])
              .filter((p: { opportunityScore: number }) => p.opportunityScore >= minScore)
            eligible.forEach(p => highScoreIds.push(p.id))
          } catch { /* skip chunk */ }
        }

        log(`${highScoreIds.length} posts scored ≥ ${minScore} — converting to leads…`)

        for (const postId of highScoreIds) {
          try {
            const res = await fetch(`/api/reddit-posts/${postId}/convert`, { method: 'POST' })
            const data = await res.json()
            if (data.success && !data.alreadyExists) convertedCount++
          } catch { /* skip */ }
        }

        setStepStatus('convert', 'done', `${convertedCount} new leads created`, convertedCount)
        log(`Conversion complete — ${convertedCount} leads created from ${highScoreIds.length} qualifying posts`)
        setRun(prev => ({ ...prev, convertedLeads: convertedCount }))
      } else {
        setStepStatus('convert', 'skipped', 'No posts to convert')
      }

      // ── STEP 5: Apollo enrichment ────────────────────────────────────
      setStepStatus('enrich', 'running')
      log('Fetching unenriched leads…')
      try {
        const leadsRes = await fetch('/api/leads?status=discovered&limit=100')
        const leadsData = await leadsRes.json()
        const unenriched: Array<{ id: string }> = (leadsData.data ?? []).filter(
          (l: { apolloEnriched: boolean }) => !l.apolloEnriched
        )
        if (unenriched.length > 0) {
          log(`Queuing ${unenriched.length} leads for Apollo enrichment…`)
          const res = await fetch('/api/leads/bulk-enrich', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ leadIds: unenriched.map(l => l.id) }),
          })
          const data = await res.json()
          enrichedCount = data.enqueued ?? 0
          setStepStatus('enrich', 'done', `${enrichedCount} leads queued`, enrichedCount)
          log(`Apollo enrichment queued for ${enrichedCount} leads (runs in background)`)
          if (data.inngestDown) {
            log('⚠ Inngest dev server not running — start it with: npx inngest-cli@latest dev')
          }
        } else {
          setStepStatus('enrich', 'done', 'All leads already enriched')
          log('All discovered leads are already enriched')
        }
        setRun(prev => ({ ...prev, enrichedLeads: enrichedCount }))
      } catch {
        setStepStatus('enrich', 'error', 'Enrichment failed')
        log('✗ Apollo enrichment step failed')
      }

      // ── STEP 6: Create Instantly campaign ────────────────────────────
      if (config.automation_campaign_name) {
        setStepStatus('campaign', 'running')
        log(`Creating Instantly campaign: "${config.automation_campaign_name}"…`)
        try {
          const res = await fetch('/api/campaigns', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: config.automation_campaign_name,
              subject: `Quick question for ${config.agencyName || 'your business'}`,
            }),
          })
          const data = await res.json()
          if (data.success || data.data) {
            campaignId = data.data?.id ?? null
            setStepStatus('campaign', 'done', `Campaign "${config.automation_campaign_name}" ready`)
            log(`Campaign created successfully`)
            setRun(prev => ({ ...prev, campaignId }))
          } else {
            throw new Error(data.error ?? 'Unknown error')
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unknown error'
          setStepStatus('campaign', 'error', msg)
          log(`✗ Campaign creation failed: ${msg}`)
        }
      } else {
        setStepStatus('campaign', 'skipped', 'No campaign name configured')
        log('Campaign step skipped — no campaign name set in Settings')
      }

      // ── Done ─────────────────────────────────────────────────────────
      log('─────────────────────────────────────────')
      log(`✓ Automation complete! ${convertedCount} leads created, ${enrichedCount} queued for enrichment`)
      setRun(prev => ({ ...prev, running: false, done: true }))

    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      log(`✗ Fatal error: ${msg}`)
      setRun(prev => ({ ...prev, running: false, error: msg }))
    }
  }

  // ── Config readiness check ─────────────────────────────────────────
  const hasReddit = !!(config?.automation_subreddits && config?.automation_keywords)
  const hasGMaps = !!(config?.automation_gmaps_category && config?.automation_gmaps_city)
  const isReady = hasReddit || hasGMaps
  const isRunning = run.running

  if (loadingConfig) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-cream-500" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-cream-900">Full Automation</h1>
          <p className="text-cream-500">One button — scrape, analyze, convert, enrich, outreach.</p>
        </div>
        <Link href="/settings" className="flex items-center gap-1.5 text-sm text-cream-600 hover:text-cream-900 px-3 py-1.5 bg-cream-200 rounded-lg">
          <Settings className="w-3.5 h-3.5" /> Configure
        </Link>
      </div>

      {/* Config summary */}
      <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
        <p className="text-xs font-semibold text-cream-600 uppercase tracking-wider mb-3">Current Profile</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <ConfigRow icon={MessageSquare} label="Subreddits" value={config?.automation_subreddits || '—'} ok={hasReddit} />
          <ConfigRow icon={Search} label="Keywords" value={config?.automation_keywords || '—'} ok={!!config?.automation_keywords} />
          <ConfigRow icon={Clock} label="Timeframe" value={config?.automation_timeframe ?? 'month'} ok />
          <ConfigRow icon={Star} label="Min AI score" value={`≥ ${config?.automation_min_score ?? 60}/100`} ok />
          <ConfigRow icon={Users} label="Google Maps" value={config?.automation_gmaps_category && config.automation_gmaps_city ? `${config.automation_gmaps_category} in ${config.automation_gmaps_city}` : '—'} ok={hasGMaps} />
          <ConfigRow icon={Send} label="Campaign" value={config?.automation_campaign_name || 'None (skip)'} ok={!!config?.automation_campaign_name} />
        </div>

        {!isReady && (
          <div className="mt-4 flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>Configure at least <strong>Subreddits + Keywords</strong> or <strong>Google Maps location</strong> in Settings before running.</span>
          </div>
        )}
      </div>

      {/* THE BUTTON */}
      <div className="relative">
        <button
          onClick={runAutomation}
          disabled={isRunning || !isReady}
          className={`w-full py-5 rounded-2xl text-lg font-bold transition-all duration-200 flex items-center justify-center gap-3 shadow-lg ${
            isRunning
              ? 'bg-amber-400 text-white cursor-not-allowed'
              : !isReady
              ? 'bg-cream-300 text-cream-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0'
          }`}
        >
          {isRunning
            ? <><Loader2 className="w-6 h-6 animate-spin" /> Running Automation…</>
            : <><Zap className="w-6 h-6" /> Run Full Automation</>
          }
        </button>
        {run.done && !isRunning && (
          <button
            onClick={() => { setSteps(buildSteps()); setRun({ running: false, done: false, error: null, logs: [], totalLeads: 0, convertedLeads: 0, enrichedLeads: 0, campaignId: null }) }}
            className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 text-sm text-white/70 hover:text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>

      {/* Results summary */}
      {run.done && (
        <div className="grid grid-cols-3 gap-3">
          <ResultCard value={run.convertedLeads} label="Leads Created" color="text-green-600" />
          <ResultCard value={run.enrichedLeads} label="Queued for Enrichment" color="text-amber-600" />
          <ResultCard value={run.campaignId ? 1 : 0} label="Campaign Created" color="text-blue-600" />
        </div>
      )}

      {/* Step tracker */}
      <div className="bg-cream-100 border border-cream-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-cream-200">
          <p className="text-sm font-semibold text-cream-900">Pipeline Steps</p>
        </div>
        <div className="divide-y divide-cream-200">
          {steps.map((step, i) => {
            const Icon = step.icon
            return (
              <div key={step.id} className={`flex items-start gap-3 px-5 py-4 transition-colors ${step.status === 'running' ? 'bg-amber-50' : ''}`}>
                <div className="flex-shrink-0 mt-0.5 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-cream-200 text-cream-600">
                  {step.status === 'idle' ? i + 1 : statusIcon(step.status)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 text-cream-500 flex-shrink-0" />
                    <p className="text-sm font-medium text-cream-900">{step.label}</p>
                    {step.count !== undefined && step.status === 'done' && (
                      <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">{step.count}</span>
                    )}
                  </div>
                  <p className="text-xs text-cream-500 mt-0.5">
                    {step.result ?? step.detail}
                  </p>
                </div>
                {step.status === 'done' && (
                  <Link
                    href={
                      step.id === 'reddit' || step.id === 'analyze' ? '/prospector/reddit' :
                      step.id === 'gmaps' ? '/prospector/google-maps' :
                      step.id === 'convert' || step.id === 'enrich' ? '/leads' :
                      step.id === 'campaign' ? '/outbound/campaigns' : '#'
                    }
                    className="flex-shrink-0 p-1 text-cream-400 hover:text-cream-700"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Live log */}
      {run.logs.length > 0 && (
        <div className="bg-[#1a0f04] rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#3d2408] flex items-center gap-2">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
            </div>
            <span className="text-xs text-[#6b4a2a] font-mono">automation.log</span>
          </div>
          <div className="p-4 font-mono text-xs text-green-300 max-h-64 overflow-y-auto space-y-1 scrollbar-thin">
            {run.logs.map((line, i) => (
              <p key={i} className={line.startsWith('[') ? 'text-green-300' : 'text-green-500'}>{line}</p>
            ))}
            <div ref={logsEndRef} />
          </div>
        </div>
      )}

      {/* Navigation hints */}
      <div className="text-xs text-cream-400 text-center pb-2">
        After automation runs → <Link href="/leads" className="text-cream-600 hover:underline">Lead Hub</Link>
        {' · '}<Link href="/pipeline" className="text-cream-600 hover:underline">Pipeline</Link>
        {' · '}<Link href="/outbound/campaigns" className="text-cream-600 hover:underline">Campaigns</Link>
      </div>
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────

function ConfigRow({ icon: Icon, label, value, ok }: { icon: React.ElementType; label: string; value: string; ok?: boolean }) {
  return (
    <div className="flex items-start gap-2 p-2.5 bg-cream-50 rounded-lg">
      <Icon className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${ok ? 'text-amber-500' : 'text-cream-400'}`} />
      <div className="min-w-0">
        <p className="text-xs text-cream-500">{label}</p>
        <p className="text-sm font-medium text-cream-800 truncate">{value}</p>
      </div>
    </div>
  )
}

function ResultCard({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="bg-cream-100 border border-cream-200 rounded-xl p-4 text-center">
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-cream-500 mt-1">{label}</p>
    </div>
  )
}

function buildSteps(): Step[] {
  return [
    { id: 'reddit', label: 'Scrape Reddit', detail: 'Search configured subreddits for pain points', icon: MessageSquare, status: 'idle' },
    { id: 'gmaps', label: 'Scrape Google Maps', detail: 'Find local businesses by category & city', icon: Search, status: 'idle' },
    { id: 'analyze', label: 'AI Analysis', detail: 'Score each post for opportunity (minimax-2.7)', icon: Zap, status: 'idle' },
    { id: 'convert', label: 'Convert to Leads', detail: 'Create Lead + Company for high-score posts', icon: Users, status: 'idle' },
    { id: 'enrich', label: 'Apollo Enrichment', detail: 'Enrich unenriched leads (email, phone, LinkedIn)', icon: Star, status: 'idle' },
    { id: 'campaign', label: 'Create Campaign', detail: 'Set up Instantly campaign for outreach', icon: Send, status: 'idle' },
  ]
}
