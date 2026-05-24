import { randomUUID } from 'node:crypto';
import { ChargeModel, OrderStatus, Role, SettlementEntry } from '@daojia/shared';
import { PrismaService } from '../prisma.service';
import {
  CreateOrderRecordInput,
  CreateSafetyEventInput,
  CreateSettlementLedgerInput,
  DaojiaRepository,
  Merchant,
  OrderRecord,
  SafetyEvent,
  ServiceItem,
  SettlementLedger,
  Technician,
} from './daojia.repository';

type PrismaServiceRecord = {
  id: string;
  name: string;
  city: string;
  durationMinutes: number;
  amountCents: number;
  chargeModel: string;
  active: boolean;
};

type PrismaMerchantRecord = {
  id: string;
  name: string;
  auditStatus: string;
};

type PrismaTechnicianRecord = {
  id: string;
  name: string;
  auditStatus: string;
  merchantId: string | null;
};

type PrismaOrderRecord = {
  id: string;
  customerId: string;
  serviceId: string;
  scheduledStart: Date;
  address: string;
  amountCents: number;
  chargeModel: string;
  status: string;
  technicianId: string | null;
};

type PrismaSettlementLedgerRecord = {
  id: string;
  orderId: string;
  transactionId: string;
  entries: Array<{
    party: string;
    amountCents: number;
  }>;
};

type PrismaSafetyEventRecord = {
  id: string;
  orderId: string;
  reporterRole: string;
  reporterId: string;
  reason: string;
  createdAt: Date;
};

export class PrismaDaojiaRepository implements DaojiaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async reset(): Promise<void> {
    // reset 只给测试和本地开发使用；生产环境应使用 migration + seed，而不是清库。
    await this.prisma.$transaction([
      this.prisma.safetyEvent.deleteMany(),
      this.prisma.settlementEntry.deleteMany(),
      this.prisma.settlementLedger.deleteMany(),
      this.prisma.bookingOrder.deleteMany(),
      this.prisma.technician.deleteMany(),
      this.prisma.merchant.deleteMany(),
      this.prisma.serviceItem.deleteMany(),
    ]);

    await this.prisma.serviceItem.create({
      data: {
        id: 'service-shoulder-neck',
        name: '肩颈舒缓 60 分钟',
        city: '佛山',
        durationMinutes: 60,
        amountCents: 30000,
        chargeModel: ChargeModel.PLATFORM_COMMISSION,
        active: true,
      },
    });
    await this.prisma.merchant.create({
      data: {
        id: 'merchant-foshan-001',
        name: '佛山合规试点门店',
        auditStatus: 'PENDING',
      },
    });
    await this.prisma.technician.create({
      data: {
        id: 'tech-001',
        name: '试点技师 001',
        auditStatus: 'PENDING',
        merchantId: 'merchant-foshan-001',
      },
    });
  }

  async listActiveServices(): Promise<ServiceItem[]> {
    const records = await this.prisma.serviceItem.findMany({
      where: { active: true },
      orderBy: { id: 'asc' },
    });
    return records.map(mapServiceItem);
  }

  async findActiveService(serviceId: string): Promise<ServiceItem | undefined> {
    const record = await this.prisma.serviceItem.findFirst({
      where: { id: serviceId, active: true },
    });
    return record ? mapServiceItem(record) : undefined;
  }

  async createOrder(input: CreateOrderRecordInput): Promise<OrderRecord> {
    const record = await this.prisma.bookingOrder.create({
      data: {
        id: `order-${randomUUID()}`,
        customerId: input.customerId,
        serviceId: input.serviceId,
        scheduledStart: new Date(input.scheduledStart),
        address: input.address,
        amountCents: input.amountCents,
        chargeModel: input.chargeModel,
        status: OrderStatus.PENDING_PAYMENT,
      },
    });
    return mapOrder(record);
  }

  async findOrder(orderId: string): Promise<OrderRecord | undefined> {
    const record = await this.prisma.bookingOrder.findUnique({ where: { id: orderId } });
    return record ? mapOrder(record) : undefined;
  }

  async saveOrder(order: OrderRecord): Promise<OrderRecord> {
    const record = await this.prisma.bookingOrder.update({
      where: { id: order.id },
      data: {
        customerId: order.customerId,
        serviceId: order.serviceId,
        scheduledStart: new Date(order.scheduledStart),
        address: order.address,
        amountCents: order.amountCents,
        chargeModel: order.chargeModel,
        status: order.status,
        technicianId: order.technicianId ?? null,
      },
    });
    return mapOrder(record);
  }

  async listOrders(): Promise<OrderRecord[]> {
    const records = await this.prisma.bookingOrder.findMany({ orderBy: { id: 'asc' } });
    return records.map(mapOrder);
  }

  async findSettlementLedger(
    orderId: string,
    transactionId: string,
  ): Promise<SettlementLedger | undefined> {
    const record = await this.prisma.settlementLedger.findUnique({
      where: {
        orderId_transactionId: {
          orderId,
          transactionId,
        },
      },
      include: { entries: true },
    });
    return record ? mapSettlementLedger(record) : undefined;
  }

  async createSettlementLedger(input: CreateSettlementLedgerInput): Promise<SettlementLedger> {
    const existing = await this.findSettlementLedger(input.orderId, input.transactionId);
    if (existing) {
      return existing;
    }

    try {
      const record = await this.prisma.settlementLedger.create({
        data: {
          id: input.id,
          orderId: input.orderId,
          transactionId: input.transactionId,
          entries: {
            create: input.entries.map((entry) => ({
              party: entry.party,
              amountCents: entry.amountCents,
            })),
          },
        },
        include: { entries: true },
      });
      return mapSettlementLedger(record);
    } catch (error) {
      if (!isUniqueConflict(error)) {
        throw error;
      }
      const racedExisting = await this.findSettlementLedger(input.orderId, input.transactionId);
      if (!racedExisting) {
        throw error;
      }
      return racedExisting;
    }
  }

  async listSettlements(): Promise<SettlementLedger[]> {
    const records = await this.prisma.settlementLedger.findMany({
      include: { entries: true },
      orderBy: { id: 'asc' },
    });
    return records.map(mapSettlementLedger);
  }

  async findMerchant(merchantId: string): Promise<Merchant | undefined> {
    const record = await this.prisma.merchant.findUnique({ where: { id: merchantId } });
    return record ? mapMerchant(record) : undefined;
  }

  async saveMerchant(merchant: Merchant): Promise<Merchant> {
    const record = await this.prisma.merchant.update({
      where: { id: merchant.id },
      data: {
        name: merchant.name,
        auditStatus: merchant.auditStatus,
      },
    });
    return mapMerchant(record);
  }

  async findTechnician(technicianId: string): Promise<Technician | undefined> {
    const record = await this.prisma.technician.findUnique({ where: { id: technicianId } });
    return record ? mapTechnician(record) : undefined;
  }

  async saveTechnician(technician: Technician): Promise<Technician> {
    const record = await this.prisma.technician.update({
      where: { id: technician.id },
      data: {
        name: technician.name,
        auditStatus: technician.auditStatus,
        merchantId: technician.merchantId ?? null,
      },
    });
    return mapTechnician(record);
  }

  async createSafetyEvent(input: CreateSafetyEventInput): Promise<SafetyEvent> {
    const record = await this.prisma.safetyEvent.create({
      data: {
        id: `safety-${randomUUID()}`,
        orderId: input.orderId,
        reporterRole: input.reporterRole,
        reporterId: input.reporterId,
        reason: input.reason,
      },
    });
    return mapSafetyEvent(record);
  }
}

function mapServiceItem(record: PrismaServiceRecord): ServiceItem {
  return {
    id: record.id,
    name: record.name,
    city: record.city,
    durationMinutes: record.durationMinutes,
    amountCents: record.amountCents,
    chargeModel: record.chargeModel as ChargeModel,
    active: record.active,
  };
}

function mapMerchant(record: PrismaMerchantRecord): Merchant {
  return {
    id: record.id,
    name: record.name,
    auditStatus: record.auditStatus as Merchant['auditStatus'],
  };
}

function mapTechnician(record: PrismaTechnicianRecord): Technician {
  return {
    id: record.id,
    name: record.name,
    auditStatus: record.auditStatus as Technician['auditStatus'],
    merchantId: record.merchantId ?? undefined,
  };
}

function mapOrder(record: PrismaOrderRecord): OrderRecord {
  return {
    id: record.id,
    customerId: record.customerId,
    serviceId: record.serviceId,
    scheduledStart: record.scheduledStart.toISOString(),
    address: record.address,
    amountCents: record.amountCents,
    chargeModel: record.chargeModel as ChargeModel,
    status: record.status as OrderStatus,
    technicianId: record.technicianId ?? undefined,
  };
}

function mapSettlementLedger(record: PrismaSettlementLedgerRecord): SettlementLedger {
  return {
    id: record.id,
    orderId: record.orderId,
    transactionId: record.transactionId,
    entries: record.entries.map((entry) => ({
      party: entry.party as SettlementEntry['party'],
      amountCents: entry.amountCents,
    })),
  };
}

function mapSafetyEvent(record: PrismaSafetyEventRecord): SafetyEvent {
  return {
    id: record.id,
    orderId: record.orderId,
    reporterRole: record.reporterRole as Role,
    reporterId: record.reporterId,
    reason: record.reason,
    createdAt: record.createdAt.toISOString(),
  };
}

function isUniqueConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}
