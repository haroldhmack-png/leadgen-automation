import { getSetting } from '@/lib/utils/get-setting'

const DEFAULT_MODEL = 'minimax/minimax-2.7'

export async function callOpenRouter(
  prompt: string,
  system?: string,
  maxTokens = 1024,
): Promise<string> {
  const apiKey = await getSetting('OPENROUTER_API_KEY')
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is not set')

  const model = await getSetting('AI_MODEL') || DEFAULT_MODEL
  const messages: { role: string; content: string }[] = []
  if (system) messages.push({ role: 'system', content: system })
  messages.push({ role: 'user', content: prompt })

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost:3456',
      'X-Title': 'LeadGen Automation Platform',
    },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`OpenRouter error ${res.status}: ${err}`)
  }

  const data = await res.json()
  if (data.error) throw new Error(data.error.message ?? 'OpenRouter error')
  return data.choices[0].message.content as string
}

/** Alias kept for backward compatibility with existing callers */
export const callClaude = callOpenRouter

export async function callClaudeWithSystem(
  system: string,
  userMessage: string,
  maxTokens = 1024,
): Promise<string> {
  return callOpenRouter(userMessage, system, maxTokens)
}
