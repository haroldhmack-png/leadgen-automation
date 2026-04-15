'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Login failed')
        return
      }

      window.location.href = '/dashboard'
    } catch {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-50">
      <div className="bg-cream-100 border border-cream-200 rounded-xl shadow-cream-md p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-cream-900 mb-2 text-center">
          LeadGen Automation
        </h1>
        <p className="text-cream-500 text-center mb-6">Enter your password</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-cream-700 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 bg-cream-200 border border-cream-300 rounded-lg text-cream-900"
              placeholder="Enter password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 bg-cream-700 hover:bg-cream-800 text-cream-50 rounded-lg disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Continue'}
          </button>

          <p className="text-xs text-cream-500 text-center">
            Password: demo
          </p>
        </form>
      </div>
    </div>
  )
}