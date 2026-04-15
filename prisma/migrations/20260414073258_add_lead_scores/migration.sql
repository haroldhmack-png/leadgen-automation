-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Lead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "linkedinUrl" TEXT,
    "jobTitle" TEXT,
    "companyId" TEXT NOT NULL,
    "apolloId" TEXT,
    "apolloEnriched" BOOLEAN NOT NULL DEFAULT false,
    "highTicketScore" INTEGER NOT NULL DEFAULT 0,
    "easeOfWinScore" INTEGER NOT NULL DEFAULT 0,
    "overallScore" INTEGER NOT NULL DEFAULT 0,
    "apolloEnrichedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'discovered',
    "pipelineStage" TEXT NOT NULL DEFAULT 'discovery',
    "notes" TEXT,
    "tags" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Lead_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Lead" ("apolloEnriched", "apolloEnrichedAt", "apolloId", "companyId", "createdAt", "email", "firstName", "id", "jobTitle", "lastName", "linkedinUrl", "notes", "phone", "pipelineStage", "status", "tags", "updatedAt") SELECT "apolloEnriched", "apolloEnrichedAt", "apolloId", "companyId", "createdAt", "email", "firstName", "id", "jobTitle", "lastName", "linkedinUrl", "notes", "phone", "pipelineStage", "status", "tags", "updatedAt" FROM "Lead";
DROP TABLE "Lead";
ALTER TABLE "new_Lead" RENAME TO "Lead";
CREATE UNIQUE INDEX "Lead_email_key" ON "Lead"("email");
CREATE UNIQUE INDEX "Lead_apolloId_key" ON "Lead"("apolloId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
