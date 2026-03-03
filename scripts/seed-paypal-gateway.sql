-- Seed PayPal as secondary USD payment gateway
-- Uses the same organization as existing ccavenue gateways

INSERT INTO "PaymentGatewayConfig" (
  id, gateway, "isEnabled", "isDefault", "testMode",
  credentials, "supportedCurrencies", "supportedMethods",
  "organizationId", "createdAt", "updatedAt"
)
SELECT
  gen_random_uuid(),
  'paypal_usd',
  true,
  false,
  true,
  '{"clientId": "", "clientSecret": "", "webhookId": ""}'::jsonb,
  '["USD"]'::jsonb,
  '["paypal"]'::jsonb,
  "organizationId",
  NOW(),
  NOW()
FROM "PaymentGatewayConfig"
WHERE gateway = 'ccavenue_usd'
LIMIT 1
ON CONFLICT DO NOTHING;
