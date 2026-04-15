import { Inngest } from 'inngest'

export const inngest = new Inngest({
  id: 'leadgen-platform',
  eventKey: process.env.INNGEST_EVENT_KEY || 'local-dev-key',
})