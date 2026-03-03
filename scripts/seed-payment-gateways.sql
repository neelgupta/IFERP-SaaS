-- Seed CCAvenue payment gateways for INR and USD
-- Uses the PaymentGatewayConfig table

-- First, get the organization ID
DO $$
DECLARE
  org_id TEXT;
BEGIN
  SELECT id INTO org_id FROM "Organization" LIMIT 1;
  
  IF org_id IS NULL THEN
    RAISE EXCEPTION 'No organization found';
  END IF;

  -- Delete existing ccavenue configs for this org
  DELETE FROM "PaymentGatewayConfig" 
  WHERE "organizationId" = org_id 
  AND gateway IN ('ccavenue_inr', 'ccavenue_usd');

  -- Insert CCAvenue INR gateway (for India users)
  INSERT INTO "PaymentGatewayConfig" (
    id, gateway, "organizationId", "isEnabled", "isDefault", "testMode",
    credentials, "supportedCurrencies", "supportedMethods",
    "webhookSecret", "createdAt", "updatedAt"
  ) VALUES (
    gen_random_uuid(),
    'ccavenue_inr',
    org_id,
    true,
    true,
    true,
    jsonb_build_object(
      'merchantId', '',
      'accessCode', '',
      'workingKey', '',
      'displayName', 'CCAvenue (INR)',
      'description', 'Indian payment gateway - Cards, UPI, Net Banking'
    ),
    '["INR"]'::jsonb,
    '["card", "upi", "netbanking", "wallet"]'::jsonb,
    '',
    NOW(),
    NOW()
  );

  -- Insert CCAvenue USD gateway (for international users)
  INSERT INTO "PaymentGatewayConfig" (
    id, gateway, "organizationId", "isEnabled", "isDefault", "testMode",
    credentials, "supportedCurrencies", "supportedMethods",
    "webhookSecret", "createdAt", "updatedAt"
  ) VALUES (
    gen_random_uuid(),
    'ccavenue_usd',
    org_id,
    true,
    true,
    true,
    jsonb_build_object(
      'merchantId', '',
      'accessCode', '',
      'workingKey', '',
      'displayName', 'CCAvenue (USD)',
      'description', 'International payment gateway - Cards, PayPal'
    ),
    '["USD"]'::jsonb,
    '["card", "paypal"]'::jsonb,
    '',
    NOW(),
    NOW()
  );

  RAISE NOTICE 'Seeded CCAvenue gateways for org: %', org_id;
END $$;

-- Verify
SELECT id, gateway, "isEnabled", "isDefault", "testMode", 
       credentials->>'displayName' as display_name,
       "supportedCurrencies"
FROM "PaymentGatewayConfig"
ORDER BY gateway;
