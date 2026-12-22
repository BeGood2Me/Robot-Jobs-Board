-- CreateEnum
CREATE TYPE "PaidListingTier" AS ENUM ('featured', 'standard');

-- CreateEnum
CREATE TYPE "FeaturedWaitlistStatus" AS ENUM ('waiting', 'promoted', 'cancelled');

-- AlterTable
ALTER TABLE "PaidListing" ADD COLUMN "tier" "PaidListingTier" NOT NULL DEFAULT 'featured';
ALTER TABLE "PaidListing" ADD COLUMN "onFeaturedWaitlist" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "FeaturedWaitlist" (
    "id" TEXT NOT NULL,
    "paidListingId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "status" "FeaturedWaitlistStatus" NOT NULL DEFAULT 'waiting',
    "queuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "promotedAt" TIMESTAMP(3),

    CONSTRAINT "FeaturedWaitlist_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FeaturedWaitlist_paidListingId_key" ON "FeaturedWaitlist"("paidListingId");
CREATE UNIQUE INDEX "FeaturedWaitlist_jobId_key" ON "FeaturedWaitlist"("jobId");
CREATE INDEX "FeaturedWaitlist_status_queuedAt_idx" ON "FeaturedWaitlist"("status", "queuedAt");
CREATE INDEX "PaidListing_tier_idx" ON "PaidListing"("tier");

-- AddForeignKey
ALTER TABLE "FeaturedWaitlist" ADD CONSTRAINT "FeaturedWaitlist_paidListingId_fkey" FOREIGN KEY ("paidListingId") REFERENCES "PaidListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;