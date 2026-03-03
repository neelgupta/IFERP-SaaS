-- Fix manual contacts that have countryCode baked into the phone field
-- but NULL countryCode column. This handles the common +91 prefix case
-- and other common country codes.

-- Step 1: Fix contacts where phone starts with +91 and countryCode is NULL
UPDATE synced_contacts
SET 
  "countryCode" = '91',
  phone = REGEXP_REPLACE(phone, '^\+91', '')
WHERE "countryCode" IS NULL
  AND phone IS NOT NULL
  AND phone LIKE '+91%';

-- Step 2: Fix contacts where phone starts with +1 and countryCode is NULL
UPDATE synced_contacts
SET 
  "countryCode" = '1',
  phone = REGEXP_REPLACE(phone, '^\+1', '')
WHERE "countryCode" IS NULL
  AND phone IS NOT NULL
  AND phone LIKE '+1%';

-- Step 3: Fix contacts where phone starts with +44 and countryCode is NULL
UPDATE synced_contacts
SET 
  "countryCode" = '44',
  phone = REGEXP_REPLACE(phone, '^\+44', '')
WHERE "countryCode" IS NULL
  AND phone IS NOT NULL
  AND phone LIKE '+44%';

-- Step 4: Fix contacts where phone starts with +971 and countryCode is NULL
UPDATE synced_contacts
SET 
  "countryCode" = '971',
  phone = REGEXP_REPLACE(phone, '^\+971', '')
WHERE "countryCode" IS NULL
  AND phone IS NOT NULL
  AND phone LIKE '+971%';

-- Step 5: Generic catch-all for any remaining + prefixed phones
-- Extracts 1-3 digit country code from the phone
UPDATE synced_contacts
SET 
  "countryCode" = REGEXP_REPLACE(phone, '^\+(\d{1,3}).*$', '\1'),
  phone = REGEXP_REPLACE(phone, '^\+\d{1,3}', '')
WHERE "countryCode" IS NULL
  AND phone IS NOT NULL
  AND phone LIKE '+%';
