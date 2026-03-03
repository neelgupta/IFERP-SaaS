import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function seedPaymentGateways() {
  console.log("Seeding payment gateways...")

  const gateways = [
    {
      name: "ccavenue",
      displayName: "CCAvenue",
      supportedCurrencies: ["INR", "USD"],
      isEnabled: true,
      priority: 1,
      isTestMode: true,
    },
    {
      name: "razorpay",
      displayName: "Razorpay",
      supportedCurrencies: ["INR"],
      isEnabled: true,
      priority: 2,
      isTestMode: true,
    },
    {
      name: "cashfree",
      displayName: "Cashfree",
      supportedCurrencies: ["INR"],
      isEnabled: false,
      priority: 3,
      isTestMode: true,
    },
    {
      name: "instamojo",
      displayName: "Instamojo",
      supportedCurrencies: ["INR"],
      isEnabled: false,
      priority: 4,
      isTestMode: true,
    },
    {
      name: "stripe",
      displayName: "Stripe",
      supportedCurrencies: ["USD"],
      isEnabled: true,
      priority: 1,
      isTestMode: true,
    },
    {
      name: "paypal",
      displayName: "PayPal",
      supportedCurrencies: ["USD"],
      isEnabled: false,
      priority: 2,
      isTestMode: true,
    },
  ]

  for (const gateway of gateways) {
    await prisma.paymentGatewayConfig.upsert({
      where: { name: gateway.name },
      update: gateway,
      create: gateway,
    })
    console.log(`✓ Seeded gateway: ${gateway.displayName}`)
  }
}

async function seedCurrencyConfig() {
  console.log("Seeding currency configurations...")

  const currencies = [
    {
      code: "INR",
      name: "Indian Rupee",
      symbol: "₹",
      symbolPosition: "before",
      decimalPlaces: 2,
      decimalSeparator: ".",
      thousandsSeparator: ",",
      isBaseCurrency: true,
      isActive: true,
    },
    {
      code: "USD",
      name: "US Dollar",
      symbol: "$",
      symbolPosition: "before",
      decimalPlaces: 2,
      decimalSeparator: ".",
      thousandsSeparator: ",",
      isBaseCurrency: false,
      isActive: true,
    },
  ]

  for (const currency of currencies) {
    await prisma.currencyConfig.upsert({
      where: { code: currency.code },
      update: currency,
      create: currency,
    })
    console.log(`✓ Seeded currency: ${currency.code}`)
  }
}

async function seedExchangeRate() {
  console.log("Seeding initial exchange rate...")

  await prisma.exchangeRate.create({
    data: {
      fromCurrency: "USD",
      toCurrency: "INR",
      rate: 83.0,
      source: "manual",
      updatedBy: "system",
      notes: "Initial system rate",
    },
  })
  console.log("✓ Seeded exchange rate: 1 USD = 83.00 INR")
}

async function seedExchangeRateConfig() {
  console.log("Seeding exchange rate configuration...")

  await prisma.exchangeRateConfig.create({
    data: {
      managementMode: "manual",
      requireApproval: true,
    },
  })
  console.log("✓ Seeded exchange rate config: Manual mode")
}

async function seedTaxConfig() {
  console.log("Seeding tax configurations...")

  await prisma.taxConfig.upsert({
    where: { country: "IN" },
    update: {},
    create: {
      country: "IN",
      taxName: "GST",
      taxRate: 18.0,
      isInclusive: false,
      isEnabled: false,
      hsnCode: "999293",
      studentExemption: true,
      eduInstitutionExemption: false,
    },
  })
  console.log("✓ Seeded tax config: India GST (disabled)")
}

async function seedServicePricing() {
  console.log("Seeding service pricing...")

  const services = [
    {
      serviceKey: "plagiarism_check",
      serviceName: "Plagiarism Check",
      description: "Professional plagiarism detection report",
      priceINR: 1450,
      priceUSD: 20,
      isActive: true,
    },
    {
      serviceKey: "fast_track_review",
      serviceName: "Fast Track Review",
      description: "Expedited review within 3 business days",
      priceINR: 3600,
      priceUSD: 50,
      isActive: true,
    },
    {
      serviceKey: "publication_fee",
      serviceName: "Publication Fee",
      description: "Fee for publishing accepted paper",
      priceINR: 7200,
      priceUSD: 100,
      isActive: true,
    },
    {
      serviceKey: "certificate_shipping",
      serviceName: "Certificate Shipping",
      description: "Physical certificate delivery",
      priceINR: 720,
      priceUSD: 25,
      isActive: true,
    },
  ]

  for (const service of services) {
    await prisma.servicePricing.upsert({
      where: { serviceKey: service.serviceKey },
      update: service,
      create: service,
    })
    console.log(`✓ Seeded service: ${service.serviceName}`)
  }
}

async function main() {
  try {
    await seedPaymentGateways()
    await seedCurrencyConfig()
    await seedExchangeRate()
    await seedExchangeRateConfig()
    await seedTaxConfig()
    await seedServicePricing()

    console.log("\n✅ Database seeding completed successfully!")
  } catch (error) {
    console.error("Error seeding database:", error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()
