-- Add Virtual and In-Person pricing columns to RegistrationCategory table
-- These replace the old INR/USD based pricing with participation mode based pricing

-- Add Virtual pricing columns
ALTER TABLE "RegistrationCategory" 
ADD COLUMN IF NOT EXISTS "earlyBirdPriceVirtual" DECIMAL(10, 2);

ALTER TABLE "RegistrationCategory" 
ADD COLUMN IF NOT EXISTS "standardPriceVirtual" DECIMAL(10, 2);

ALTER TABLE "RegistrationCategory" 
ADD COLUMN IF NOT EXISTS "onSpotPriceVirtual" DECIMAL(10, 2);

-- Add In-Person pricing columns
ALTER TABLE "RegistrationCategory" 
ADD COLUMN IF NOT EXISTS "earlyBirdPriceInPerson" DECIMAL(10, 2);

ALTER TABLE "RegistrationCategory" 
ADD COLUMN IF NOT EXISTS "standardPriceInPerson" DECIMAL(10, 2);

ALTER TABLE "RegistrationCategory" 
ADD COLUMN IF NOT EXISTS "onSpotPriceInPerson" DECIMAL(10, 2);
