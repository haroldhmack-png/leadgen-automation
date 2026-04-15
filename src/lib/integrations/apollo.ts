import axios from 'axios'

const APOLLO_BASE_URL = 'https://api.apollo.io/v1'

export interface ApolloPerson {
  id: string
  first_name: string
  last_name: string
  email?: string
  phone?: string
  linkedin_url?: string
  title?: string
  organization?: {
    name: string
    website_url?: string
  }
}

export async function enrichPerson(email: string, apiKey: string): Promise<ApolloPerson | null> {
  try {
    const response = await axios.post(
      `${APOLLO_BASE_URL}/people/match`,
      { api_key: apiKey, email }
    )
    return response.data.person || null
  } catch (error) {
    console.error('Apollo enrich error:', error)
    return null
  }
}

export async function bulkEnrichPeople(
  emails: string[],
  apiKey: string,
  onProgress?: (processed: number) => void
): Promise<ApolloPerson[]> {
  const results: ApolloPerson[] = []
  const batchSize = 10

  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize)
    
    try {
      const response = await axios.post(
        `${APOLLO_BASE_URL}/people/bulk_match`,
        { api_key: apiKey, emails: batch }
      )

      const matched = response.data.matched_results || []
      results.push(...matched.map((r: { person: ApolloPerson }) => r.person).filter(Boolean))
    } catch (error) {
      console.error('Apollo bulk enrich error:', error)
    }

    if (onProgress) {
      onProgress(Math.min(i + batchSize, emails.length))
    }

    if (i + batchSize < emails.length) {
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  }

  return results
}

export async function searchOrganizations(
  query: string,
  apiKey: string,
  page = 1
): Promise<{ organizations: { name: string; website_url: string; founded_year?: number }[] }> {
  try {
    const response = await axios.get(`${APOLLO_BASE_URL}/mixed_organizations/search`, {
      params: {
        api_key: apiKey,
        q: query,
        page,
      },
    })
    return response.data
  } catch (error) {
    console.error('Apollo search error:', error)
    return { organizations: [] }
  }
}

export function getApolloClient(apiKey: string) {
  return {
    enrichPerson: (email: string) => enrichPerson(email, apiKey),
    bulkEnrich: (emails: string[], onProgress?: (p: number) => void) => bulkEnrichPeople(emails, apiKey, onProgress),
    searchOrgs: (query: string, page?: number) => searchOrganizations(query, apiKey, page),
  }
}