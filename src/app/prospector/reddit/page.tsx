'use client'

import { useState } from 'react'
import { Search, Loader2, ChevronUp, ExternalLink, Zap, Plus, Check, Sparkles, Users } from 'lucide-react'

interface RedditPost {
  id: string
  redditId: string
  title: string
  subreddit: string
  score: number
  numComments: number
  url: string
  selfText: string | null
  opportunityScore: number
  painPoints: string | null
  aiAnalysis: string | null
}

type Step = 'idle' | 'scraping' | 'analyzing' | 'converting' | 'done'

export default function RedditProspectorPage() {
  const [subreddit, setSubreddit] = useState('')
  const [query, setQuery] = useState('')
  const [timeframe, setTimeframe] = useState('month')
  const [step, setStep] = useState<Step>('idle')
  const [error, setError] = useState('')
  const [posts, setPosts] = useState<RedditPost[]>([])
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set())
  const [convertedIds, setConvertedIds] = useState<Set<string>>(new Set())
  const [convertingIds, setConvertingIds] = useState<Set<string>>(new Set())
  const [analyzeProgress, setAnalyzeProgress] = useState(0)
  const [convertCount, setConvertCount] = useState(0)

  // ── Scrape ──────────────────────────────────────────────────────────
  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault()
    setStep('scraping')
    setError('')
    setPosts([])
    setConvertedIds(new Set())
    setAnalyzeProgress(0)
    setConvertCount(0)

    try {
      const res = await fetch('/api/scraping/reddit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subreddit, query, limit: 25, timeframe }),
      })
      const data = await res.json()

      if (!data.success) { setError(data.error || 'Failed to scrape'); setStep('idle'); return }

      // Fetch saved posts
      const postsRes = await fetch(`/api/scraping/reddit?jobId=${data.jobId}`)
      const postsData = await postsRes.json()
      const fetchedPosts: RedditPost[] = postsData.data ?? []
      setPosts(fetchedPosts)
      setStep('idle')
    } catch {
      setError('An error occurred while scraping')
      setStep('idle')
    }
  }

  // ── Analyze single post ─────────────────────────────────────────────
  const analyzePost = async (postId: string): Promise<RedditPost | null> => {
    setAnalyzingIds(prev => new Set(prev).add(postId))
    try {
      const res = await fetch('/api/reddit-posts/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postIds: [postId] }),
      })
      const data = await res.json()
      if (data.success && data.data[postId]) {
        const analysis = data.data[postId]
        setPosts(prev => prev.map(p => p.id === postId ? {
          ...p,
          painPoints: JSON.stringify(analysis.painPoints ?? []),
          opportunityScore: analysis.opportunityScore ?? p.opportunityScore,
          aiAnalysis: JSON.stringify(analysis),
        } : p))
        return posts.find(p => p.id === postId) ?? null
      }
    } catch { /* silent */ } finally {
      setAnalyzingIds(prev => { const s = new Set(prev); s.delete(postId); return s })
    }
    return null
  }

  // ── Analyze ALL posts ────────────────────────────────────────────────
  const analyzeAll = async () => {
    if (posts.length === 0) return
    setStep('analyzing')
    setAnalyzeProgress(0)

    for (let i = 0; i < posts.length; i++) {
      await analyzePost(posts[i].id)
      setAnalyzeProgress(Math.round(((i + 1) / posts.length) * 100))
    }
    setStep('idle')
  }

  // ── Convert single post ─────────────────────────────────────────────
  const convertPost = async (postId: string) => {
    setConvertingIds(prev => new Set(prev).add(postId))
    try {
      const res = await fetch(`/api/reddit-posts/${postId}/convert`, { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        setConvertedIds(prev => new Set(prev).add(postId))
        setConvertCount(prev => prev + 1)
      }
    } catch { /* silent */ } finally {
      setConvertingIds(prev => { const s = new Set(prev); s.delete(postId); return s })
    }
  }

  // ── Convert all high-score posts ─────────────────────────────────────
  const convertHighScore = async () => {
    const targets = posts.filter(p => p.opportunityScore >= 60 && !convertedIds.has(p.id))
    if (targets.length === 0) return
    setStep('converting')
    for (const post of targets) {
      await convertPost(post.id)
    }
    setStep('idle')
  }

  const highScorePosts = posts.filter(p => p.opportunityScore >= 60 && !convertedIds.has(p.id))
  const analyzedCount = posts.filter(p => p.opportunityScore > 0).length
  const isRunning = step !== 'idle'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-cream-900">Reddit Prospector</h1>
        <p className="text-cream-500">Scrape subreddits → AI-analyze pain points → convert to leads in one flow</p>
      </div>

      {/* Search form */}
      <div className="bg-cream-100 border border-cream-200 rounded-xl p-5">
        <form onSubmit={handleScrape} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-cream-700 mb-1">Subreddit</label>
              <input
                value={subreddit}
                onChange={e => setSubreddit(e.target.value)}
                placeholder="smallbusiness"
                className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-amber-400 text-sm"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-cream-700 mb-1">Search Query</label>
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="need marketing help"
                className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 placeholder-cream-400 focus:outline-none focus:border-amber-400 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-cream-700 mb-1">Timeframe</label>
              <select
                value={timeframe}
                onChange={e => setTimeframe(e.target.value)}
                className="w-full px-3 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900 focus:outline-none focus:border-amber-400 text-sm"
              >
                <option value="day">Past day</option>
                <option value="week">Past week</option>
                <option value="month">Past month</option>
                <option value="year">Past year</option>
                <option value="all">All time</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={isRunning}
            className="w-full py-2.5 bg-cream-700 hover:bg-cream-800 text-cream-50 rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
          >
            {step === 'scraping' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {step === 'scraping' ? 'Searching Reddit…' : 'Search Reddit'}
          </button>
        </form>
      </div>

      {/* Automation toolbar — shown once we have posts */}
      {posts.length > 0 && (
        <div className="bg-[#2C1A08] rounded-xl p-4 flex flex-wrap items-center gap-3">
          <div className="flex-1 text-sm text-[#c9a87a]">
            <span className="font-semibold text-white">{posts.length}</span> posts found
            {analyzedCount > 0 && <> · <span className="font-semibold text-amber-400">{analyzedCount}</span> analyzed</>}
            {convertCount > 0 && <> · <span className="font-semibold text-green-400">{convertCount}</span> converted to leads</>}
          </div>

          {/* Step 1: Analyze all */}
          <button
            onClick={analyzeAll}
            disabled={isRunning}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
          >
            {step === 'analyzing'
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Analyzing… {analyzeProgress}%</>
              : <><Zap className="w-3.5 h-3.5" /> Analyze All with AI</>
            }
          </button>

          {/* Step 2: Convert high-score */}
          <button
            onClick={convertHighScore}
            disabled={isRunning || highScorePosts.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
          >
            {step === 'converting'
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Converting…</>
              : <><Users className="w-3.5 h-3.5" /> Convert High-Score ({highScorePosts.length})</>
            }
          </button>
        </div>
      )}

      {/* Analyze progress bar */}
      {step === 'analyzing' && (
        <div className="bg-cream-100 border border-cream-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2 text-sm">
            <span className="text-cream-700 font-medium flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" /> Analyzing posts with AI…
            </span>
            <span className="text-cream-500">{analyzeProgress}%</span>
          </div>
          <div className="w-full bg-cream-200 rounded-full h-2">
            <div className="bg-amber-500 h-2 rounded-full transition-all duration-300" style={{ width: `${analyzeProgress}%` }} />
          </div>
        </div>
      )}

      {/* Post list */}
      {posts.length > 0 && (
        <div className="space-y-2.5">
          {posts.map((post) => {
            const painPoints: string[] = (() => {
              try { return post.painPoints ? JSON.parse(post.painPoints) : [] } catch { return [] }
            })()
            const isConverted = convertedIds.has(post.id)
            const isConverting = convertingIds.has(post.id)
            const isAnalyzing = analyzingIds.has(post.id)
            const scoreColor = post.opportunityScore >= 70
              ? 'text-green-600' : post.opportunityScore >= 40
              ? 'text-amber-600' : post.opportunityScore > 0
              ? 'text-cream-500' : 'text-cream-400'

            return (
              <div
                key={post.id}
                className={`bg-cream-100 border rounded-xl p-4 transition-all ${
                  isConverted ? 'border-green-300 bg-green-50' : 'border-cream-200 hover:border-cream-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Score column */}
                  <div className="flex flex-col items-center text-center min-w-[42px] pt-0.5">
                    <ChevronUp className="w-3.5 h-3.5 text-cream-400" />
                    <span className="text-sm font-bold text-cream-800">{post.score}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-cream-900 leading-snug">{post.title}</h3>
                      {post.opportunityScore > 0 && (
                        <span className={`text-xs font-bold flex-shrink-0 ${scoreColor}`}>
                          {post.opportunityScore}/100
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-cream-500 mt-1">
                      r/{post.subreddit} · {post.numComments} comments
                    </p>
                    {post.selfText && (
                      <p className="text-xs text-cream-600 mt-1.5 line-clamp-2">{post.selfText}</p>
                    )}
                    {painPoints.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {painPoints.slice(0, 4).map((pp, i) => (
                          <span key={i} className="px-2 py-0.5 text-xs bg-amber-100 text-amber-700 rounded-full">{pp}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-1.5 flex-shrink-0">
                    <a href={post.url} target="_blank" rel="noopener noreferrer"
                      className="p-1.5 text-cream-400 hover:text-cream-700 rounded transition-colors" title="Open on Reddit">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => analyzePost(post.id)}
                      disabled={isAnalyzing || isRunning}
                      className="p-1.5 text-cream-400 hover:text-amber-600 rounded disabled:opacity-40 transition-colors"
                      title="Analyze with AI"
                    >
                      {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => convertPost(post.id)}
                      disabled={isConverted || isConverting || isRunning}
                      className={`p-1.5 rounded transition-colors ${
                        isConverted
                          ? 'text-green-600 cursor-default'
                          : 'text-cream-400 hover:text-green-600 disabled:opacity-40'
                      }`}
                      title={isConverted ? 'Converted to lead' : 'Convert to lead'}
                    >
                      {isConverting
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : isConverted
                        ? <Check className="w-4 h-4" />
                        : <Plus className="w-4 h-4" />
                      }
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
