import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const suffix = Date.now().toString(36);
const orderId = `smoke-order-${suffix}`;
const ledgerId = `smoke-settlement-${suffix}`;
const transactionId = `smoke-transaction-${suffix}`;

try {
  await assertSeedData();
  await createSmokeOrder();
  await assertSettlementUniqueness();
  console.log('Prisma PostgreSQL smoke check passed');
} finally {
  await cleanupSmokeData();
  await prisma.$disconnect();
}

async function assertSeedData() {
  const [service, merchant, technician] = await Promise.all([
    prisma.serviceItem.findUnique({ where: { id: 'service-shoulder-neck' } }),
    prisma.merchant.findUnique({ where: { id: 'merchant-foshan-001' } }),
    prisma.technician.findUnique({ where: { id: 'tech-001' } }),
  ]);

  if (!service?.active) {
    throw new Error('Missing active seed service: service-shoulder-neck');
  }
  if (merchant?.auditStatus !== 'PENDING') {
    throw new Error('Missing pending seed merchant: merchant-foshan-001');
  }
  if (technician?.merchantId !== 'merchant-foshan-001') {
    throw new Error('Missing seed technician: tech-001');
  }
}

async function createSmokeOrder() {
  await prisma.bookingOrder.create({
    data: {
      id: orderId,
      customerId: 'smoke-customer',
      serviceId: 'service-shoulder-neck',
      scheduledStart: new Date('2026-06-01T12:00:00.000Z'),
      address: '佛山市禅城区 smoke 测试地址',
      amountCents: 30000,
      chargeModel: 'PLATFORM_COMMISSION',
      status: 'PENDING_PAYMENT',
    },
  });
}

async function assertSettlementUniqueness() {
  await prisma.settlementLedger.create({
    data: {
      id: ledgerId,
      orderId,
      transactionId,
      entries: {
        create: [
          { party: 'PROVIDER', amountCents: 22500 },
          { party: 'CITY_OPERATOR', amountCents: 4500 },
          { party: 'PLATFORM', amountCents: 2100 },
          { party: 'RISK_RESERVE', amountCents: 900 },
        ],
      },
    },
  });

  try {
    await prisma.settlementLedger.create({
      data: {
        id: `${ledgerId}-duplicate`,
        orderId,
        transactionId,
      },
    });
  } catch (error) {
    if (error?.code === 'P2002') {
      const ledger = await prisma.settlementLedger.findUnique({
        where: {
          orderId_transactionId: {
            orderId,
            transactionId,
          },
        },
      });
      if (!ledger) {
        throw new Error('Unique conflict occurred but existing settlement ledger was not found');
      }
      return;
    }
    throw error;
  }

  throw new Error('Expected duplicate orderId + transactionId to fail with P2002');
}

async function cleanupSmokeData() {
  await prisma.settlementLedger.deleteMany({ where: { orderId } });
  await prisma.bookingOrder.deleteMany({ where: { id: orderId } });
}
