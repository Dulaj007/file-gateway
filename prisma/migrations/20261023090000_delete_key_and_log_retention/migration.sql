-- AlterTable
ALTER TABLE "FileItem" ADD COLUMN "deleteKeyHash" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Setting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "siteName" TEXT NOT NULL DEFAULT 'FileGateway',
    "siteTagline" TEXT NOT NULL DEFAULT '',
    "metaTitle" TEXT NOT NULL DEFAULT '',
    "metaDescription" TEXT NOT NULL DEFAULT '',
    "ogImageUrl" TEXT NOT NULL DEFAULT '',
    "faviconUrl" TEXT NOT NULL DEFAULT '',
    "themeDefault" TEXT NOT NULL DEFAULT 'system',
    "accentColor" TEXT NOT NULL DEFAULT '#6366f1',
    "storageCapBytes" BIGINT NOT NULL DEFAULT 32212254720,
    "imageMaxBytes" BIGINT NOT NULL DEFAULT 10485760,
    "videoMaxBytes" BIGINT NOT NULL DEFAULT 524288000,
    "zipMaxBytes" BIGINT NOT NULL DEFAULT 524288000,
    "ipDailyMaxUploads" INTEGER NOT NULL DEFAULT 20,
    "ipDailyMaxBytes" BIGINT NOT NULL DEFAULT 1073741824,
    "bandwidthLimitKBps" INTEGER NOT NULL DEFAULT 200,
    "timerStartSeconds" INTEGER NOT NULL DEFAULT 5,
    "timerArticleSeconds" INTEGER NOT NULL DEFAULT 8,
    "timerFinalSeconds" INTEGER NOT NULL DEFAULT 5,
    "defaultExpiry" TEXT NOT NULL DEFAULT '7d',
    "articleHops" INTEGER NOT NULL DEFAULT 2,
    "logRetentionDays" INTEGER NOT NULL DEFAULT 90,
    "mainDomain" TEXT NOT NULL DEFAULT '',
    "article1Domain" TEXT NOT NULL DEFAULT '',
    "article2Domain" TEXT NOT NULL DEFAULT '',
    "middleDomain" TEXT NOT NULL DEFAULT '',
    "displayDomain" TEXT,
    "adminSecretPath" TEXT NOT NULL DEFAULT 'admin',
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Setting" ("accentColor", "adminSecretPath", "article1Domain", "article2Domain", "articleHops", "bandwidthLimitKBps", "defaultExpiry", "displayDomain", "faviconUrl", "id", "imageMaxBytes", "ipDailyMaxBytes", "ipDailyMaxUploads", "mainDomain", "metaDescription", "metaTitle", "middleDomain", "ogImageUrl", "siteName", "siteTagline", "storageCapBytes", "themeDefault", "timerArticleSeconds", "timerFinalSeconds", "timerStartSeconds", "updatedAt", "videoMaxBytes", "zipMaxBytes") SELECT "accentColor", "adminSecretPath", "article1Domain", "article2Domain", "articleHops", "bandwidthLimitKBps", "defaultExpiry", "displayDomain", "faviconUrl", "id", "imageMaxBytes", "ipDailyMaxBytes", "ipDailyMaxUploads", "mainDomain", "metaDescription", "metaTitle", "middleDomain", "ogImageUrl", "siteName", "siteTagline", "storageCapBytes", "themeDefault", "timerArticleSeconds", "timerFinalSeconds", "timerStartSeconds", "updatedAt", "videoMaxBytes", "zipMaxBytes" FROM "Setting";
DROP TABLE "Setting";
ALTER TABLE "new_Setting" RENAME TO "Setting";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
