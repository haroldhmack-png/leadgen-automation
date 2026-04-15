import { inngest } from '@/lib/inngest/client'
import { prisma } from '@/lib/db'
import { enrichPerson } from '@/lib/integrations/apollo'

export const apolloEnrichFunction = inngest.createFunction(
  { id: 'apollo-enrich-single', name: 'Apollo Enrich Lead', triggers: [{ event: 'enrich/apollo.single' }] },
  async ({ event, step }) => {
    const eventData = event.data as { leadId: string }
    const leadId = eventData.leadId

    const lead = await step.run('fetch-lead', async () => {
      return await prisma.lead.findUnique({
        where: { id: leadId },
        include: { company: true },
      })
    })

    if (!lead) return { error: 'Lead not found' }
    if (!lead.email) return { error: 'Lead has no email' }
    if (lead.apolloEnriched) return { skipped: true, reason: 'Already enriched' }

    const enriched = await step.run('enrich-with-apollo', async () => {
      const settings = await prisma.appSetting.findMany()
      const apiKey = settings.find(s => s.key === 'APOLLO_API_KEY')?.value || ''
      if (!apiKey) return null
      return await enrichPerson(lead.email!, apiKey)
    })

    if (enriched) {
      await step.run('save-enrichment', async () => {
        await prisma.lead.update({
          where: { id: leadId },
          data: {
            email: enriched.email ?? lead.email,
            phone: enriched.phone ?? lead.phone,
            linkedinUrl: enriched.linkedin_url ?? lead.linkedinUrl,
            jobTitle: enriched.title ?? lead.jobTitle,
            apolloId: enriched.id,
            apolloEnriched: true,
            apolloEnrichedAt: new Date(),
            status: 'enriched',
            pipelineStage: 'enriched',
          }
        })

        await prisma.pipelineEvent.create({
          data: {
            leadId,
            fromStage: lead.pipelineStage,
            toStage: 'enriched',
            triggeredBy: 'system',
            note: 'Enriched via Apollo.io',
          },
        })
      })
    }

    return { leadId, enriched: !!enriched }
  }
)
