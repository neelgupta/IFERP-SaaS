-- Migration 091: Seed RegistrationCategory data for existing conference
-- Matches the pricing matrix from the conference registration UI:
--   Delegate: Early Bird 7000 / Standard 8000 / On-Spot 9000
--   Student:  Early Bird 5000 / Standard 6000 / On-Spot 7000

INSERT INTO "RegistrationCategory" (
  "id", "organizationId", "conferenceId", "name", "slug", "description",
  "price", "earlyBirdPrice", "standardPrice", "onSpotPrice", "currency",
  "categoryType", "isGroupCategory", "minGroupSize", "maxGroupSize",
  "allowedForPaperPresentation", "includesQrPasses", "includesAccommodation",
  "includesMeals", "isActive", "sortOrder", "earlyBirdDeadline",
  "metadata", "createdAt", "updatedAt"
) VALUES
(
  'regcat-delegate-icai2024',
  '9a02cd69-a02f-4806-8c56-78fd451bda27',
  'conf-1',
  'Delegate',
  'delegate',
  'Researchers, faculty, and industry professionals',
  7000, 7000, 8000, 9000, 'INR',
  'delegate', true, 1, 10,
  true, 1, false,
  true, true, 1, '2026-06-30T23:59:59',
  '{"requiresIdVerification": false}'::jsonb, NOW(), NOW()
),
(
  'regcat-student-icai2024',
  '9a02cd69-a02f-4806-8c56-78fd451bda27',
  'conf-1',
  'Student',
  'student',
  'Full-time students with valid ID',
  5000, 5000, 6000, 7000, 'INR',
  'student', true, 1, 10,
  true, 1, false,
  true, true, 2, '2026-06-30T23:59:59',
  '{"requiresIdVerification": true, "idVerificationNote": "Entry will be allowed only after verifying a valid student ID card."}'::jsonb, NOW(), NOW()
)
ON CONFLICT (id) DO UPDATE SET
  "price" = EXCLUDED."price",
  "earlyBirdPrice" = EXCLUDED."earlyBirdPrice",
  "standardPrice" = EXCLUDED."standardPrice",
  "onSpotPrice" = EXCLUDED."onSpotPrice",
  "updatedAt" = NOW();
