-- Clear broken contentRedacted values so they get regenerated
-- The old values had no line breaks due to the \s regex bug consuming newlines
UPDATE "MessagingMessage" 
SET "contentRedacted" = NULL 
WHERE "senderType" = 'CUSTOMER' 
AND "contentRedacted" IS NOT NULL;
