-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_DownloadSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fileId" TEXT NOT NULL,
    "stops" TEXT NOT NULL DEFAULT 'article1,article2,final',
    "currentStep" INTEGER NOT NULL DEFAULT 2,
    "nonce" TEXT NOT NULL,
    "stepStartedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitorIp" TEXT,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "downloadIp" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL
);
INSERT INTO "new_DownloadSession" ("completed", "createdAt", "currentStep", "expiresAt", "fileId", "id", "nonce", "visitorIp") SELECT "completed", "createdAt", "currentStep", "expiresAt", "fileId", "id", "nonce", "visitorIp" FROM "DownloadSession";
DROP TABLE "DownloadSession";
ALTER TABLE "new_DownloadSession" RENAME TO "DownloadSession";
CREATE INDEX "DownloadSession_expiresAt_idx" ON "DownloadSession"("expiresAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
