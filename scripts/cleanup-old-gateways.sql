-- Remove old razorpay and stripe gateway entries, keep only ccavenue_inr and ccavenue_usd
DELETE FROM "PaymentGatewayConfig" 
WHERE gateway NOT IN ('ccavenue_inr', 'ccavenue_usd');

-- Verify remaining records
SELECT id, gateway, "isEnabled", "isDefault", "supportedCurrencies", "testMode"
FROM "PaymentGatewayConfig"
ORDER BY gateway;
