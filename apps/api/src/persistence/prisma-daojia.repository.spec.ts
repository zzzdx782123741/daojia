import { ChargeModel, OrderStatus, Role } from '@daojia/shared';
import { PrismaDaojiaRepository } from './prisma-daojia.repository';

describe('PrismaDaojiaRepository', () => {
  let prisma: FakePrismaClient;
  let repository: PrismaDaojiaRepository;

  beforeEach(() => {
    prisma = new FakePrismaClient();
    repository = new PrismaDaojiaRepository(prisma as never);
  });

  it('resets mutable records and restores deterministic Foshan seed data', async () => {
    prisma.serviceItems.push({
      id: 'old-service',
      name: '旧服务',
      city: '佛山',
      durationMinutes: 30,
      amountCents: 10000,
      chargeModel: 'PLATFORM_COMMISSION',
      active: true,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    await repository.reset();

    await expect(repository.listActiveServices()).resolves.toEqual([
      expect.objectContaining({
        id: 'service-shoulder-neck',
        city: '佛山',
        active: true,
      }),
    ]);
    expect(prisma.bookingOrders).toEqual([]);
    expect(prisma.settlementLedgers).toEqual([]);
    expect(prisma.safetyEvents).toEqual([]);
  });

  it('maps order records between domain strings and Prisma dates', async () => {
    await repository.reset();

    const order = await repository.createOrder({
      customerId: 'customer-1',
      serviceId: 'service-shoulder-neck',
      scheduledStart: '2026-06-01T12:00:00.000Z',
      address: '佛山市禅城区季华路',
      amountCents: 30000,
      chargeModel: ChargeModel.PLATFORM_COMMISSION,
    });

    expect(order).toEqual(
      expect.objectContaining({
        customerId: 'customer-1',
        scheduledStart: '2026-06-01T12:00:00.000Z',
        status: OrderStatus.PENDING_PAYMENT,
      }),
    );
    expect(prisma.bookingOrders[0].scheduledStart).toBeInstanceOf(Date);
  });

  it('returns the existing settlement ledger for duplicate order transaction pairs', async () => {
    await repository.reset();
    const order = await repository.createOrder({
      customerId: 'customer-1',
      serviceId: 'service-shoulder-neck',
      scheduledStart: '2026-06-01T12:00:00.000Z',
      address: '佛山市禅城区季华路',
      amountCents: 30000,
      chargeModel: ChargeModel.PLATFORM_COMMISSION,
    });

    const first = await repository.createSettlementLedger({
      id: `settlement-${order.id}`,
      orderId: order.id,
      transactionId: 'wx-tx-001',
      entries: [{ party: 'PLATFORM', amountCents: 2100 }],
    });
    const second = await repository.createSettlementLedger({
      id: `settlement-${order.id}`,
      orderId: order.id,
      transactionId: 'wx-tx-001',
      entries: [{ party: 'PLATFORM', amountCents: 2100 }],
    });

    expect(second).toEqual(first);
    expect(prisma.settlementLedgers).toHaveLength(1);
  });

  it('returns the existing settlement ledger when a concurrent create hits the unique constraint', async () => {
    await repository.reset();
    const order = await repository.createOrder({
      customerId: 'customer-1',
      serviceId: 'service-shoulder-neck',
      scheduledStart: '2026-06-01T12:00:00.000Z',
      address: '佛山市禅城区季华路',
      amountCents: 30000,
      chargeModel: ChargeModel.PLATFORM_COMMISSION,
    });
    await repository.createSettlementLedger({
      id: `settlement-${order.id}`,
      orderId: order.id,
      transactionId: 'wx-tx-001',
      entries: [{ party: 'PLATFORM', amountCents: 2100 }],
    });
    prisma.hideNextSettlementFind = true;
    prisma.forceNextSettlementUniqueConflict = true;

    const ledger = await repository.createSettlementLedger({
      id: `settlement-${order.id}`,
      orderId: order.id,
      transactionId: 'wx-tx-001',
      entries: [{ party: 'PLATFORM', amountCents: 2100 }],
    });

    expect(ledger.transactionId).toBe('wx-tx-001');
    expect(prisma.settlementLedgers).toHaveLength(1);
  });

  it('records safety events with reporter role and ISO timestamp mapping', async () => {
    await repository.reset();
    const order = await repository.createOrder({
      customerId: 'customer-1',
      serviceId: 'service-shoulder-neck',
      scheduledStart: '2026-06-01T12:00:00.000Z',
      address: '佛山市禅城区季华路',
      amountCents: 30000,
      chargeModel: ChargeModel.PLATFORM_COMMISSION,
    });

    const event = await repository.createSafetyEvent({
      orderId: order.id,
      reporterRole: Role.TECHNICIAN,
      reporterId: 'tech-001',
      reason: 'CUSTOMER_ADDRESS_RISK',
    });

    expect(event).toEqual(
      expect.objectContaining({
        orderId: order.id,
        reporterRole: Role.TECHNICIAN,
        reporterId: 'tech-001',
        reason: 'CUSTOMER_ADDRESS_RISK',
      }),
    );
    expect(new Date(event.createdAt).toISOString()).toBe(event.createdAt);
  });
});

type FakeServiceItem = {
  id: string;
  name: string;
  city: string;
  durationMinutes: number;
  amountCents: number;
  chargeModel: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type FakeMerchant = {
  id: string;
  name: string;
  auditStatus: string;
  createdAt: Date;
  updatedAt: Date;
};

type FakeTechnician = {
  id: string;
  name: string;
  auditStatus: string;
  merchantId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type FakeBookingOrder = {
  id: string;
  customerId: string;
  serviceId: string;
  scheduledStart: Date;
  address: string;
  amountCents: number;
  chargeModel: string;
  status: string;
  technicianId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type FakeSettlementEntry = {
  id: string;
  ledgerId: string;
  party: string;
  amountCents: number;
  createdAt: Date;
};

type FakeSettlementLedger = {
  id: string;
  orderId: string;
  transactionId: string;
  entries: FakeSettlementEntry[];
  createdAt: Date;
};

type FakeSafetyEvent = {
  id: string;
  orderId: string;
  reporterRole: string;
  reporterId: string;
  reason: string;
  createdAt: Date;
};

class FakePrismaClient {
  serviceItems: FakeServiceItem[] = [];
  merchants: FakeMerchant[] = [];
  technicians: FakeTechnician[] = [];
  bookingOrders: FakeBookingOrder[] = [];
  settlementLedgers: FakeSettlementLedger[] = [];
  safetyEvents: FakeSafetyEvent[] = [];
  forceNextSettlementUniqueConflict = false;
  hideNextSettlementFind = false;

  readonly serviceItem = {
    deleteMany: async () => {
      this.serviceItems = [];
    },
    create: async ({ data }: { data: FakeServiceItem }) => {
      const record = withTimestamps(data);
      this.serviceItems.push(record);
      return record;
    },
    findMany: async ({ where }: { where?: { active?: boolean } } = {}) =>
      this.serviceItems.filter((item) => where?.active === undefined || item.active === where.active),
    findFirst: async ({ where }: { where: { id: string; active?: boolean } }) =>
      this.serviceItems.find(
        (item) =>
          item.id === where.id && (where.active === undefined || item.active === where.active),
      ) ?? null,
  };

  readonly merchant = {
    deleteMany: async () => {
      this.merchants = [];
    },
    create: async ({ data }: { data: FakeMerchant }) => {
      const record = withTimestamps(data);
      this.merchants.push(record);
      return record;
    },
    findUnique: async ({ where }: { where: { id: string } }) =>
      this.merchants.find((item) => item.id === where.id) ?? null,
    update: async ({ where, data }: { where: { id: string }; data: Partial<FakeMerchant> }) => {
      const record = this.merchants.find((item) => item.id === where.id);
      if (!record) {
        throw new Error('Merchant not found');
      }
      Object.assign(record, data, { updatedAt: new Date() });
      return record;
    },
  };

  readonly technician = {
    deleteMany: async () => {
      this.technicians = [];
    },
    create: async ({ data }: { data: FakeTechnician }) => {
      const record = withTimestamps(data);
      this.technicians.push(record);
      return record;
    },
    findUnique: async ({ where }: { where: { id: string } }) =>
      this.technicians.find((item) => item.id === where.id) ?? null,
    update: async ({ where, data }: { where: { id: string }; data: Partial<FakeTechnician> }) => {
      const record = this.technicians.find((item) => item.id === where.id);
      if (!record) {
        throw new Error('Technician not found');
      }
      Object.assign(record, data, { updatedAt: new Date() });
      return record;
    },
  };

  readonly bookingOrder = {
    deleteMany: async () => {
      this.bookingOrders = [];
    },
    create: async ({ data }: { data: FakeBookingOrder }) => {
      const record = withTimestamps(data);
      this.bookingOrders.push(record);
      return record;
    },
    findUnique: async ({ where }: { where: { id: string } }) =>
      this.bookingOrders.find((item) => item.id === where.id) ?? null,
    update: async ({ where, data }: { where: { id: string }; data: Partial<FakeBookingOrder> }) => {
      const record = this.bookingOrders.find((item) => item.id === where.id);
      if (!record) {
        throw new Error('Order not found');
      }
      Object.assign(record, data, { updatedAt: new Date() });
      return record;
    },
    findMany: async () => this.bookingOrders,
  };

  readonly settlementEntry = {
    deleteMany: async () => {
      this.settlementLedgers = this.settlementLedgers.map((ledger) => ({
        ...ledger,
        entries: [],
      }));
    },
  };

  readonly settlementLedger = {
    deleteMany: async () => {
      this.settlementLedgers = [];
    },
    findUnique: async ({
      where,
    }: {
      where: { orderId_transactionId: { orderId: string; transactionId: string } };
    }) => {
      if (this.hideNextSettlementFind) {
        this.hideNextSettlementFind = false;
        return null;
      }
      return (
        this.settlementLedgers.find(
        (item) =>
          item.orderId === where.orderId_transactionId.orderId &&
          item.transactionId === where.orderId_transactionId.transactionId,
        ) ?? null
      );
    },
    create: async ({
      data,
    }: {
      data: {
        id: string;
        orderId: string;
        transactionId: string;
        entries: { create: Array<{ party: string; amountCents: number }> };
      };
    }) => {
      if (this.forceNextSettlementUniqueConflict) {
        this.forceNextSettlementUniqueConflict = false;
        throw Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
      }
      const existing = this.settlementLedgers.find(
        (item) => item.orderId === data.orderId && item.transactionId === data.transactionId,
      );
      if (existing) {
        throw Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
      }
      const ledger: FakeSettlementLedger = {
        id: data.id,
        orderId: data.orderId,
        transactionId: data.transactionId,
        createdAt: new Date(),
        entries: data.entries.create.map((entry, index) => ({
          id: `entry-${index + 1}`,
          ledgerId: data.id,
          party: entry.party,
          amountCents: entry.amountCents,
          createdAt: new Date(),
        })),
      };
      this.settlementLedgers.push(ledger);
      return ledger;
    },
    findMany: async () => this.settlementLedgers,
  };

  readonly safetyEvent = {
    deleteMany: async () => {
      this.safetyEvents = [];
    },
    create: async ({
      data,
    }: {
      data: {
        id: string;
        orderId: string;
        reporterRole: string;
        reporterId: string;
        reason: string;
      };
    }) => {
      const event = { ...data, createdAt: new Date() };
      this.safetyEvents.push(event);
      return event;
    },
  };

  async $transaction(operations: Array<Promise<unknown>>): Promise<unknown[]> {
    return Promise.all(operations);
  }
}

function withTimestamps<T extends { createdAt?: Date; updatedAt?: Date }>(
  data: T,
): T & { createdAt: Date; updatedAt: Date } {
  const now = new Date();
  return {
    ...data,
    createdAt: data.createdAt ?? now,
    updatedAt: data.updatedAt ?? now,
  };
}
