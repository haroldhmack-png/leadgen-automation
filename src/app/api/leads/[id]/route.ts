import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      company: true,
      pipelineEvents: { orderBy: { createdAt: 'desc' }, take: 20 },
      campaignLeads: { include: { campaign: true }, orderBy: { addedAt: 'desc' } },
    },
  })
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
  return NextResponse.json({ success: true, data: lead })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const body = await request.json()
    const { status, pipelineStage, notes, tags, firstName, lastName, email, phone, jobTitle } = body

    const existing = await prisma.lead.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    const lead = await prisma.lead.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(pipelineStage && { pipelineStage }),
        ...(notes !== undefined && { notes }),
        ...(tags !== undefined && { tags: JSON.stringify(tags) }),
        ...(firstName !== undefined && { firstName }),
        ...(lastName !== undefined && { lastName }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(jobTitle !== undefined && { jobTitle }),
      },
      include: { company: true },
    })

    if (pipelineStage && pipelineStage !== existing.pipelineStage) {
      await prisma.pipelineEvent.create({
        data: {
          leadId: id,
          fromStage: existing.pipelineStage,
          toStage: pipelineStage,
          triggeredBy: 'user',
          note: body.note,
        },
      })
    }

    return NextResponse.json({ success: true, data: lead })
  } catch {
    return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    await prisma.lead.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete lead' }, { status: 500 })
  }
}
