-- Delete all users created on 25/02/2026 and 26/02/2026 and their related data
-- Only using columns that exist based on actual FK relationships

-- Step 1: Delete from all tables with userId FK to User (in safe order)
DELETE FROM "AddOnPurchase" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "AuthorProfile" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "Certificate" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "ConferencePass" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "FacultyProfile" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "Invoice" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "Notification" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "OTPCode" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "Payment" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "Registration" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "Reviewer" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "StudentProfile" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "SubmissionAuthor" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "SubmissionDraft" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "SubmissionLead" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "UserGroup" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "UserSession" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "WhatsAppAuditLog" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));
DELETE FROM "login_history" WHERE "userId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));

-- Step 2: Delete Submissions authored by these users
DELETE FROM "Submission" WHERE "authorId" IN (SELECT id FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26'));

-- Step 3: Finally delete the Users
DELETE FROM "User" WHERE DATE("createdAt") IN ('2026-02-25', '2026-02-26');
