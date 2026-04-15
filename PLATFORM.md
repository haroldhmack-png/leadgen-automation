# LeadGen Automation Platform - Complete Documentation

A Next.js 14 internal dashboard for an AI lead generation agency owner. It covers two systems: **Outbound** (Reddit/website/Google Maps scraping → Apollo enrichment → Instantly.ai email campaigns) and **Ads Monitor** (LinkedIn + Google Ads performance).

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Quick Start](#quick-start)
3. [Database Schema](#database-schema)
4. [File Structure](#file-structure)
5. [Core Libraries](#core-libraries)
6. [API Endpoints](#api-endpoints)
7. [Agent Control API](#agent-control-api)
8. [UI Pages](#ui-pages)
9. [Integrations](#integrations)
10. [Theme](#theme)
11. [OpenClaw Skill](#openclaw-skill)
12. [Environment Variables](#environment-variables)

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14, App Router, TypeScript |
| Database | SQLite + Prisma ORM |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Scraping | Cheerio + axios |
| AI | Anthropic Claude API |
| Tables | @tanstack/react-table v8 |

---

## Quick Start

```bash
# Clone or navigate to project directory
cd C:\Users\bbadmin\.leadgenautomation

# Install dependencies
npm install

# Initialize Prisma (already done - skip if dev.db exists)
npx prisma migrate dev --name init

# Start development server
npm run dev

# Access at http://localhost:3456
```

### Installation Commands (Full)

```bash
# Create Next.js app
npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-git

# Install dependencies
npm install prisma @prisma/client @anthropic-ai-sdk inngest recharts cheerio axios
npm install lucide-react date-fns zod @tanstack/react-table sonner next-themes
npm install clsx tailwind-merge tailwindcss-animate
npm install -D tsx @types/cheerio

# Initialize Prisma
npx prisma init --datasource-provider sqlite
```

---

## Database Schema

**File:** `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Company {
  id              String   @id @default(cuid())
  name            String
  website         String?
  domain          String?  @unique
  industry        String?
  employeeCount  String?
  city            String?
  state           String?
  country         String?
  description     String?
  painPoints      String?  // JSON string[]
  services        String?  // JSON string[]
  googleMapsId    String?  @unique
  googleRating    Float?
  googleReviewCount Int?
  sourceType      String
  sourceUrl       String?
  rawScrapedData  String?
  highTicketScore Int      @default(0)
  easeOfWinScore  Int      @default(0)
  overallScore    Int      @default(0)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  leads           Lead[]
  scrapingJobs    ScrapingJob[]
}

model Lead {
  id              String    @id @default(cuid())
  firstName       String?
  lastName        String?
  email           String?   @unique
  phone           String?
  linkedinUrl     String?
  jobTitle        String?
  companyId       String
  company         Company   @relation(fields: [companyId], references: [id], onDelete: Cascade)
  apolloId        String?   @unique
  apolloEnriched  Boolean   @default(false)
  apolloEnrichedAt DateTime?
  status          String    @default("discovered")
  pipelineStage   String    @default("discovery")
  notes           String?
  tags            String?
  highTicketScore Int      @default(0)
  easeOfWinScore  Int      @default(0)
  overallScore    Int      @default(0)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  campaignLeads   CampaignLead[]
  pipelineEvents  PipelineEvent[]
}

model RedditPost {
  id              String    @id @default(cuid())
  redditId        String    @unique
  subreddit       String
  title           String
  selfText        String?
  url             String
  author          String?
  score           Int       @default(0)
  numComments     Int       @default(0)
  createdUtc      DateTime
  flair           String?
  painPoints      String?
  verticals       String?
  opportunityScore Int      @default(0)
  aiAnalysis      String?
  scrapingJobId   String?
  scrapingJob     ScrapingJob? @relation(fields: [scrapingJobId], references: [id])
  createdAt       DateTime  @default(now())
  comments        RedditComment[]
}

model RedditComment {
  id       String     @id @default(cuid())
  redditId String     @unique
  postId   String
  post     RedditPost @relation(fields: [postId], references: [id], onDelete: Cascade)
  author   String?
  body     String
  score    Int        @default(0)
  depth    Int        @default(0)
  createdAt DateTime  @default(now())
}

model ScrapingJob {
  id            String    @id @default(cuid())
  type          String
  status        String    @default("pending")
  config        String
  progress      Int       @default(0)
  itemsFound    Int       @default(0)
  errorMessage  String?
  startedAt     DateTime?
  completedAt   DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  companyId     String?
  company       Company?  @relation(fields: [companyId], references: [id])
  redditPosts   RedditPost[]
}

model Campaign {
  id            String    @id @default(cuid())
  instantlyId   String?   @unique
  name          String
  subject       String?
  status        String    @default("draft")
  fromName      String?
  fromEmail     String?
  totalLeads    Int       @default(0)
  emailsSent    Int       @default(0)
  opens         Int       @default(0)
  clicks        Int       @default(0)
  replies       Int       @default(0)
  bounces       Int       @default(0)
  openRate      Float     @default(0)
  replyRate     Float     @default(0)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  campaignLeads CampaignLead[]
}

model CampaignLead {
  id              String    @id @default(cuid())
  campaignId      String
  campaign        Campaign  @relation(fields: [campaignId], references: [id], onDelete: Cascade)
  leadId          String
  lead            Lead      @relation(fields: [leadId], references: [id], onDelete: Cascade)
  instantlyLeadId String?
  status          String    @default("pending")
  sentAt          DateTime?
  openedAt        DateTime?
  repliedAt      DateTime?
  addedAt        DateTime  @default(now())
  @@unique([campaignId, leadId])
}

model AdAccount {
  id             String    @id @default(cuid())
  platform       String
  accountId      String
  accountName    String
  currency       String    @default("USD")
  isConnected    Boolean   @default(false)
  accessToken    String?
  refreshToken   String?
  tokenExpiresAt DateTime?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  adCampaigns    AdCampaign[]
  @@unique([platform, accountId])
}

model AdCampaign {
  id           String    @id @default(cuid())
  adAccountId  String
  adAccount    AdAccount @relation(fields: [adAccountId], references: [id], onDelete: Cascade)
  platform     String
  externalId   String
  name         String
  status       String
  objective    String?
  startDate    DateTime?
  endDate      DateTime?
  dailyBudget  Float?
  totalBudget  Float?
  lastSyncedAt DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
  metrics      AdMetricSnapshot[]
  @@unique([platform, externalId])
}

model AdMetricSnapshot {
  id           String    @id @default(cuid())
  adCampaignId String
  adCampaign   AdCampaign @relation(fields: [adCampaignId], references: [id], onDelete: Cascade)
  date         DateTime
  impressions  Int       @default(0)
  clicks       Int       @default(0)
  conversions  Int       @default(0)
  spend        Float     @default(0)
  ctr          Float     @default(0)
  cpc          Float     @default(0)
  cpl          Float     @default(0)
  createdAt    DateTime  @default(now())
  @@unique([adCampaignId, date])
}

model PipelineEvent {
  id          String    @id @default(cuid())
  leadId      String
  lead        Lead      @relation(fields: [leadId], references: [id], onDelete: Cascade)
  fromStage   String?
  toStage     String
  triggeredBy String    @default("system")
  note        String?
  createdAt   DateTime  @default(now())
}

model AiAnalysis {
  id            String    @id @default(cuid())
  type          String
  referenceId   String
  referenceType String
  prompt        String
  response      String
  model         String    @default("claude-sonnet-4-6")
  tokensUsed    Int?
  createdAt     DateTime  @default(now())
}

model AppSetting {
  id        String    @id @default(cuid())
  key       String    @unique
  value     String
  updatedAt DateTime  @updatedAt
}
```

---

## File Structure

```
src/
├── app/
│   ├── globals.css                 # Global styles with cream theme
│   ├── layout.tsx               # Root layout
│   ├── page.tsx               # Redirects to /dashboard
│   ├── middleware.ts          # Auth middleware
│   ├── login/page.tsx          # Password login page
│   ├── dashboard/
│   │   ├── layout.tsx          # Dashboard shell with sidebar
│   │   └── page.tsx           # KPI overview
│   ├── leads/page.tsx          # Lead Hub table
│   ├── pipeline/page.tsx        # Kanban pipeline
│   ├── analytics/page.tsx       # Analytics page
│   ├── prospector/
│   │   ├── page.tsx           # Prospector index
│   │   ├── reddit/page.tsx    # Reddit scraper UI
│   │   ├── website/page.tsx  # Website scraper UI
│   │   └── google-maps/page.tsx
│   ├── outbound/
│   │   ├── campaigns/page.tsx
│   │   └── enrichment/page.tsx
│   ├── ads/
│   │   ├── linkedin/page.tsx
│   │   └── google/page.tsx
│   └── api/
│       ├── auth/route.ts
│       ├── leads/route.ts
│       ├── companies/route.ts
│       ├── scraping/reddit/route.ts
│       ├── inngest/route.ts
│       └── agent/            # All agent endpoints
├── components/
│   └── layout/
│       ├── Sidebar.tsx
│       └── TopBar.tsx
├── lib/
│   ├── db.ts                 # Prisma singleton
│   ├── utils.ts               # cn(), format helpers
│   ├── auth.ts               # Cookie auth
│   ├── agent-auth.ts        # Agent API auth
│   ├── scrapers/
│   │   ├── reddit.ts
│   │   ├── website.ts
│   │   └── google-maps.ts
│   ├── integrations/
│   │   ├── apollo.ts
│   │   └── instantly.ts
│   ├── ai/
│   │   ├── client.ts
│   │   ├── reddit-analyzer.ts
│   │   └── copy-generator.ts
│   ├── scoring/
│   │   └── lead-scorer.ts
│   └── inngest/
│       ├── client.ts
│       └── functions/
└── middleware.ts
```

---

## Core Libraries

### src/lib/db.ts
```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

### src/lib/auth.ts
Simple cookie-based password authentication.

### src/lib/agent-auth.ts
```typescript
import { NextRequest } from 'next/server'

export function validateAgentKey(req: NextRequest): boolean {
  const auth = req.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return false
  return auth.slice(7) === process.env.AGENT_API_KEY
}

export function agentUnauthorized() {
  return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
}

export function agentSuccess<T>(data: T, meta?: { count?: number }) {
  return Response.json({
    success: true,
    data,
    meta: { timestamp: new Date().toISOString(), ...meta },
  })
}

export function agentError(error: string, code = 'INTERNAL_ERROR') {
  return Response.json({ success: false, error, code }, { status: 500 })
}
```

### src/lib/scrapers/reddit.ts
```typescript
import axios from 'axios'

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LeadGenBot/1.0'

export async function searchSubreddit(
  subreddit: string,
  query: string,
  limit = 25,
  timeframe = 'month'
): Promise<RedditPost[]> {
  const url = `https://www.reddit.com/r/${subreddit}/search.json?q=${encodeURIComponent(query)}&sort=relevance&limit=${limit}&t=${timeframe}`
  
  const response = await axios.get(url, {
    headers: { 'User-Agent': USER_AGENT },
  })

  const posts: RedditPost[] = []
  const children = response.data?.data?.children || []

  for (const child of children) {
    const data = child.data
    posts.push({
      redditId: data.id,
      subreddit: data.subreddit,
      title: data.title,
      selfText: data.selftext,
      url: `https://www.reddit.com${data.permalink}`,
      author: data.author,
      score: data.score,
      numComments: data.num_comments,
      createdUtc: new Date(data.created_utc * 1000),
      flair: data.link_flair_text,
    })
  }

  return posts.slice(0, limit)
}
```

---

## API Endpoints

### Public API (UI-facing)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth` | Login with password |
| GET/POST | `/api/leads` | List/create leads |
| GET/POST | `/api/companies` | List/create companies |
| POST | `/api/scraping/reddit` | Start Reddit scrape |

### Agent API (Authenticated with Bearer token)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/agent/leads` | List/create leads |
| PATCH/DELETE | `/api/agent/leads/[id]` | Update/delete lead |
| POST | `/api/agent/leads/[id]/enrich` | Enrich single lead |
| POST | `/api/agent/leads/bulk-stage` | Move leads to stage |
| GET/POST | `/api/agent/companies` | List/create companies |
| PATCH/DELETE | `/api/agent/companies/[id]` | Update/delete company |
| GET/POST | `/api/agent/reddit-posts` | List posts / analyze |
| POST | `/api/agent/scrape/reddit` | Start Reddit scrape |
| POST | `/api/agent/scrape/website` | Start website scrape |
| POST | `/api/agent/scrape/google-maps` | Start Google Maps scrape |
| GET/POST | `/api/agent/campaigns` | List/create campaigns |
| PUT | `/api/agent/campaigns` | Sync from Instantly |
| GET/PATCH | `/api/agent/campaigns/[id]` | Get/update campaign |
| POST | `/api/agent/campaigns/[id]/leads` | Add leads to campaign |
| GET | `/api/agent/pipeline` | Get pipeline by stage |
| GET | `/api/agent/ads/summary` | Ads summary |
| GET | `/api/agent/analytics` | Platform analytics |
| GET/PATCH | `/api/agent/settings` | App settings |

---

## UI Pages

| Path | Component | Description |
|------|----------|-------------|
| `/login` | login/page.tsx | Password gate |
| `/dashboard` | dashboard/page.tsx | KPI overview |
| `/leads` | leads/page.tsx | Lead Hub table |
| `/pipeline` | pipeline/page.tsx | Kanban view |
| `/analytics` | analytics/page.tsx | Platform analytics |
| `/prospector` | prospector/index | Module index |
| `/prospector/reddit` | reddit/page.tsx | Reddit scraper |
| `/prospector/website` | website/page.tsx | Website scraper |
| `/prospector/google-maps` | google-maps/page.tsx | Maps scraper |
| `/outbound/campaigns` | campaigns/page.tsx | Campaigns list |
| `/outbound/enrichment` | enrichment/page.tsx | Enrichment queue |
| `/ads/linkedin` | linkedin/page.tsx | LinkedIn ads |
| `/ads/google` | google/page.tsx | Google ads |

---

## Integrations

### Apollo.io (`src/lib/integrations/apollo.ts`)
```typescript
export async function enrichPerson(email: string, apiKey: string): Promise<ApolloPerson | null>
export async function bulkEnrichPeople(emails: string[], apiKey: string): Promise<ApolloPerson[]>
export async function searchOrganizations(query: string, apiKey: string): Promise<{ organizations: {...}[]}>
```

### Instantly.ai (`src/lib/integrations/instantly.ts`)
```typescript
export async function getCampaigns(): Promise<InstantlyCampaign[]>
export async function createCampaign(data): Promise<InstantlyCampaign | null>
export async function addLeadToCampaign(campaignId: string, lead): Promise<InstantlyLead | null>
export async function getCampaignStats(campaignId: string): Promise<CampaignStats | null>
export async function updateCampaignStatus(campaignId: string, status): Promise<boolean>
```

### Claude AI (`src/lib/ai/client.ts`)
```typescript
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY || '' })

export async function callClaude(prompt: string, maxTokens = 1024): Promise<Message>
```

### Lead Scoring (`src/lib/scoring/lead-scorer.ts`)
```typescript
export async function scoreLead(leadId: string): Promise<LeadScores>
export async function scoreMultipleLeads(leadIds: string[]): Promise<LeadScores[]>
```

---

## Theme

### tailwind.config.ts
```typescript
import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: {
          50:  '#FEFCF7',
          100: '#FDF8EE',
          200: '#F9EFDA',
          300: '#F2E0BE',
          400: '#E8CDA0',
          500: '#D4A96A',
          600: '#B8833A',
          700: '#8F5F22',
          800: '#6B4319',
          900: '#3D2408',
        },
      },
      boxShadow: {
        'cream-sm': '0 1px 3px rgba(61, 36, 8, 0.08)',
        'cream-md': '0 4px 12px rgba(61, 36, 8, 0.10)',
        'cream-lg': '0 8px 24px rgba(61, 36, 8, 0.12)',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
export default config
```

### src/app/globals.css
```css
@layer base {
  :root {
    --background: 45 60% 97%;
    --foreground: 28 72% 14%;
    --primary: 30 60% 34%;
    --primary-foreground: 45 60% 97%;
    --secondary: 36 45% 90%;
    --muted: 38 35% 88%;
    --border: 36 40% 82%;
    --radius: 0.625rem;
  }
}

body {
  @apply bg-cream-50 text-cream-900 font-sans;
}
```

---

## OpenClaw Skill

Create at: `C:\Users\bbadmin\.openclaw\.openclaw\workspace\.agents\skills\lead-gen-automation\SKILL.md`

```markdown
---
name: lead-gen-automation
description: >
  When the user wants to control, automate, or query the LeadGen Automation Platform.
metadata:
  version: 1.0.0
---

# Lead Generation Automation — Platform Control Skill

**Base URL:** http://localhost:3456  
**Auth header:** Authorization: Bearer {AGENT_API_KEY}

## Core Capabilities

### 1. Prospecting
```bash
POST /api/agent/scrape/reddit
{ "subreddit": "smallbusiness", "query": "need marketing help", "limit": 25 }
```

### 2. Lead Hub
```bash
GET /api/agent/leads?status=discovered&minScore=60
PATCH /api/agent/leads/{id}
{ "status": "qualified", "pipelineStage": "enriched" }
POST /api/agent/leads/bulk-stage
{ "leadIds": [...], "stage": "outreach" }
```

### 3. Enrichment
```bash
POST /api/agent/leads/{id}/enrich
POST /api/agent/leads/bulk-enrich
{ "leadIds": [...] }
```

### 4. Campaigns
```bash
GET /api/agent/campaigns
POST /api/agent/campaigns
{ "name": "Campaign Name", "subject": "Subject", "fromName": "Name" }
POST /api/agent/campaigns/{id}/leads
{ "leadIds": [...] }
```

### 5. AI Copy
```bash
POST /api/agent/ai/generate-copy
{ "leadId": "..." }
```

### 6. Analytics
```bash
GET /api/agent/analytics
```

## Job Polling Pattern
```bash
1. POST /api/agent/... → { jobId }
2. GET /api/agent/jobs/{jobId}
   - status: "pending"|"running" → wait 3s, retry
   - status: "completed" → proceed
   - status: "failed" → report error
```
```

---

## Environment Variables

Create `.env` file:

```bash
# Database
DATABASE_URL="file:./dev.db"

# App Password (simple password gate)
APP_PASSWORD=your-secure-password

# API Keys
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
APOLLO_API_KEY=xxxxxxxxxxxxx
INSTANTLY_API_KEY=xxxxxxxxxxxxx

# LinkedIn Ads (optional)
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=
LINKEDIN_ACCESS_TOKEN=

# Google Ads (optional)
GOOGLE_ADS_DEVELOPER_TOKEN=
GOOGLE_ADS_CLIENT_ID=
GOOGLE_ADS_CLIENT_SECRET=
GOOGLE_ADS_REFRESH_TOKEN=
GOOGLE_ADS_CUSTOMER_ID=

# Inngest
INNGEST_EVENT_KEY=local

# Agent Control
AGENT_API_KEY=your-long-random-secret-key
APP_BASE_URL=http://localhost:3456
```

And copy to `.env.local`.

---

## Running the App

```bash
# Development
npm run dev          # Runs on port 3456

# Production build
npm run build
npm run start        # Runs on port 3456
```

Access at: **http://localhost:3456**

---

## Package.json Scripts

```json
{
  "scripts": {
    "dev": "next dev -p 3456",
    "build": "next build",
    "start": "next start -p 3456",
    "lint": "next lint"
  }
}
```

---

## Notes

- Uses SQLite file-based database (`dev.db`)
- Simple password authentication (no full auth system)
- Scrapers run synchronously in API routes (Inngest functions disabled due to type issues)
- Creamy/warm color theme throughout
- All API endpoints return `{ success, data, meta }` format
- Agent endpoints use Bearer token auth
- Middleware excludes `/api/agent/*` and `/api/inngest/*` from cookie auth