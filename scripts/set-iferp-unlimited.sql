-- Set IFERP organization limits to unlimited (-1)
UPDATE "Organization"
SET "maxUsers" = -1, "maxConferences" = -1
WHERE id = '9a02cd69-a02f-4806-8c56-78fd451bda27';
