-- Create PaperIdCounter table for daily sequential paper IDs
-- Format: #YYYY-MM-DD-NNNNNN (resets each day, 999,999 papers per day capacity)

CREATE TABLE IF NOT EXISTS "PaperIdCounter" (
  "date" DATE PRIMARY KEY,
  "lastNumber" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS "idx_paper_id_counter_date" ON "PaperIdCounter" ("date");

-- Add comment for documentation
COMMENT ON TABLE "PaperIdCounter" IS 'Tracks daily sequential paper ID counters. Each date has its own counter that resets to 0. Format: #YYYY-MM-DD-NNNNNN';
