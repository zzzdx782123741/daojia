import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.serviceItem.upsert({
    where: { id: 'service-shoulder-neck' },
    update: {
      name: '肩颈舒缓 60 分钟',
      city: '佛山',
      durationMinutes: 60,
      amountCents: 30000,
      chargeModel: 'PLATFORM_COMMISSION',
      active: true,
    },
    create: {
      id: 'service-shoulder-neck',
      name: '肩颈舒缓 60 分钟',
      city: '佛山',
      durationMinutes: 60,
      amountCents: 30000,
      chargeModel: 'PLATFORM_COMMISSION',
      active: true,
    },
  });

  await prisma.merchant.upsert({
    where: { id: 'merchant-foshan-001' },
    update: {
      name: '佛山合规试点门店',
      auditStatus: 'PENDING',
    },
    create: {
      id: 'merchant-foshan-001',
      name: '佛山合规试点门店',
      auditStatus: 'PENDING',
    },
  });

  await prisma.technician.upsert({
    where: { id: 'tech-001' },
    update: {
      name: '试点技师 001',
      auditStatus: 'PENDING',
      merchantId: 'merchant-foshan-001',
    },
    create: {
      id: 'tech-001',
      name: '试点技师 001',
      auditStatus: 'PENDING',
      merchantId: 'merchant-foshan-001',
    },
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    process.exitCode = 1;
  });
