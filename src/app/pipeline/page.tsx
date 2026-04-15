import { prisma } from '@/lib/db'

const stages = [
  { id: 'discovery', name: 'Discovery', color: 'bg-blue-100' },
  { id: 'enriched', name: 'Enriched', color: 'bg-purple-100' },
  { id: 'outreach', name: 'Outreach', color: 'bg-yellow-100' },
  { id: 'engaged', name: 'Engaged', color: 'bg-green-100' },
  { id: 'converted', name: 'Converted', color: 'bg-emerald-100' },
  { id: 'lost', name: 'Lost', color: 'bg-gray-100' },
]

async function getLeadsByStage() {
  const leads = await prisma.lead.findMany({
    include: { company: true },
    orderBy: { createdAt: 'desc' },
  })

  const byStage: Record<string, typeof leads> = {}
  for (const stage of stages) {
    byStage[stage.id] = leads.filter(l => l.pipelineStage === stage.id)
  }
  return byStage
}

export default async function PipelinePage() {
  const leadsByStage = await getLeadsByStage()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-cream-900">Pipeline</h1>
        <p className="text-cream-500">Track your leads through the conversion process</p>
      </div>

      <div className="grid grid-cols-6 gap-4 overflow-x-auto">
        {stages.map((stage) => (
          <div key={stage.id} className="min-w-[250px]">
            <div className={`rounded-t-lg p-3 ${stage.color}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-cream-900">{stage.name}</h3>
                <span className="text-sm text-cream-600">{leadsByStage[stage.id]?.length || 0}</span>
              </div>
            </div>
            <div className="bg-cream-200 rounded-b-lg p-2 space-y-2 min-h-[400px]">
              {leadsByStage[stage.id]?.map((lead) => (
                <div key={lead.id} className="bg-cream-50 p-3 rounded-lg shadow-sm">
                  <p className="font-medium text-cream-900 text-sm">
                    {lead.firstName} {lead.lastName}
                  </p>
                  <p className="text-xs text-cream-500">{lead.company.name}</p>
                  {lead.jobTitle && (
                    <p className="text-xs text-cream-500 mt-1">{lead.jobTitle}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}