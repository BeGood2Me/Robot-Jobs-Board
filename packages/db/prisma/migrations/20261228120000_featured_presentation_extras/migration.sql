-- Optional paid extras: brand highlight colour + frame style on Featured listings.
ALTER TABLE "PaidListing" ADD COLUMN "brandHighlightId" TEXT;
ALTER TABLE "PaidListing" ADD COLUMN "frameStyleId" TEXT;

ALTER TABLE "Job" ADD COLUMN "brandHighlightId" TEXT;
ALTER TABLE "Job" ADD COLUMN "frameStyleId" TEXT;

ALTER TABLE "FeaturedBoost" ADD COLUMN "brandHighlightId" TEXT;
ALTER TABLE "FeaturedBoost" ADD COLUMN "frameStyleId" TEXT;