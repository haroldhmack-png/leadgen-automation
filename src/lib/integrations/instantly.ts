import axios from 'axios'

const INSTANTLY_BASE_URL = 'https://api.instantly.ai/api/v1'

export interface InstantlyCampaign {
  id: string
  name: string
  status: 'active' | 'paused' | 'draft' | 'completed'
  created_at: string
}

export interface InstantlyLead {
  id: string
  email: string
  first_name?: string
  last_name?: string
  company_name?: string
  status: string
}

export interface CampaignStats {
  campaign_id: string
  emails_sent: number
  opens: number
  clicks: number
  replies: number
  bounces: number
  unsubscribes: number
}

function getApiKey(): string {
  const apiKey = process.env.INSTANTLY_API_KEY
  if (!apiKey) throw new Error('INSTANTLY_API_KEY not configured')
  return apiKey
}

export async function getCampaigns(): Promise<InstantlyCampaign[]> {
  try {
    const response = await axios.get(`${INSTANTLY_BASE_URL}/campaign/list`, {
      params: { api_key: getApiKey() },
    })
    return response.data.campaigns || []
  } catch (error) {
    console.error('Instantly get campaigns error:', error)
    return []
  }
}

export async function createCampaign(data: {
  name: string
  subject?: string
  from_name?: string
  from_email?: string
}): Promise<InstantlyCampaign | null> {
  try {
    const response = await axios.post(
      `${INSTANTLY_BASE_URL}/campaign/create`,
      { api_key: getApiKey(), ...data }
    )
    return response.data.campaign || null
  } catch (error) {
    console.error('Instantly create campaign error:', error)
    return null
  }
}

export async function addLeadToCampaign(
  campaignId: string,
  lead: { email: string; first_name?: string; last_name?: string; company_name?: string; personalization?: string }
): Promise<InstantlyLead | null> {
  try {
    const response = await axios.post(
      `${INSTANTLY_BASE_URL}/lead/add`,
      { api_key: getApiKey(), campaign_id: campaignId, ...lead }
    )
    return response.data.lead || null
  } catch (error) {
    console.error('Instantly add lead error:', error)
    return null
  }
}

export async function addLeadsToCampaign(
  campaignId: string,
  leads: Array<{ email: string; first_name?: string; last_name?: string; company_name?: string; personalization?: string }>
): Promise<{ added: number; failed: number }> {
  const results = { added: 0, failed: 0 }

  for (const lead of leads) {
    const result = await addLeadToCampaign(campaignId, lead)
    if (result) results.added++
    else results.failed++
  }

  return results
}

export async function getCampaignStats(campaignId: string, startDate?: string, endDate?: string): Promise<CampaignStats | null> {
  try {
    const params: Record<string, string> = { api_key: getApiKey(), campaign_id: campaignId }
    if (startDate) params.start_date = startDate
    if (endDate) params.end_date = endDate

    const response = await axios.get(`${INSTANTLY_BASE_URL}/analytics/campaign/summary`, { params })
    return response.data
  } catch (error) {
    console.error('Instantly get stats error:', error)
    return null
  }
}

export async function updateCampaignStatus(
  campaignId: string,
  status: 'active' | 'paused'
): Promise<boolean> {
  try {
    await axios.post(
      `${INSTANTLY_BASE_URL}/campaign/${status}`,
      { api_key: getApiKey(), campaign_id: campaignId }
    )
    return true
  } catch (error) {
    console.error('Instantly update status error:', error)
    return false
  }
}