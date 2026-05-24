import { ChargeModel, OrderStatus } from '@daojia/shared';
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

export function createSeededInMemoryDaojiaRepository(): InMemoryDaojiaRepository {
  return new InMemoryDaojiaRepository();
}

export class InMemoryDaojiaRepository implements DaojiaRepository {
  private services: ServiceItem[] = [];
  private merchants: Merchant[] = [];
  private technicians: Technician[] = [];
  private orders: OrderRecord[] = [];
  private settlements: SettlementLedger[] = [];
  private safetyEvents: SafetyEvent[] = [];
  private orderSequence = 1;
  private safetySequence = 1;

  constructor() {
    void this.reset();
  }

  async reset(): Promise<void> {
    this.services = [
      {
        id: 'service-shoulder-neck',
        name: '肩颈舒缓 60 分钟',
        city: '佛山',
        durationMinutes: 60,
        amountCents: 30000,
        chargeModel: ChargeModel.PLATFORM_COMMISSION,
        active: true,
      },
    ];
    this.merchants = [
      {
        id: 'merchant-foshan-001',
        name: '佛山合规试点门店',
        auditStatus: 'PENDING',
      },
    ];
    this.technicians = [
      {
        id: 'tech-001',
        name: '试点技师 001',
        auditStatus: 'PENDING',
        merchantId: 'merchant-foshan-001',
      },
    ];
    this.orders = [];
    this.settlements = [];
    this.safetyEvents = [];
    this.orderSequence = 1;
    this.safetySequence = 1;
  }

  async listActiveServices(): Promise<ServiceItem[]> {
    return this.services.filter((service) => service.active).map(cloneService);
  }

  async findActiveService(serviceId: string): Promise<ServiceItem | undefined> {
    const service = this.services.find((item) => item.id === serviceId && item.active);
    return service ? cloneService(service) : undefined;
  }

  async createOrder(input: CreateOrderRecordInput): Promise<OrderRecord> {
    const order: OrderRecord = {
      id: `order-${this.orderSequence++}`,
      customerId: input.customerId,
      serviceId: input.serviceId,
      scheduledStart: input.scheduledStart,
      address: input.address,
      amountCents: input.amountCents,
      chargeModel: input.chargeModel,
      status: OrderStatus.PENDING_PAYMENT,
    };
    this.orders.push(order);
    return cloneOrder(order);
  }

  async findOrder(orderId: string): Promise<OrderRecord | undefined> {
    const order = this.orders.find((item) => item.id === orderId);
    return order ? cloneOrder(order) : undefined;
  }

  async saveOrder(order: OrderRecord): Promise<OrderRecord> {
    const index = this.orders.findIndex((item) => item.id === order.id);
    if (index === -1) {
      throw new Error('Order not found');
    }
    this.orders[index] = cloneOrder(order);
    return cloneOrder(this.orders[index]);
  }

  async listOrders(): Promise<OrderRecord[]> {
    return this.orders.map(cloneOrder);
  }

  async findSettlementLedger(
    orderId: string,
    transactionId: string,
  ): Promise<SettlementLedger | undefined> {
    const ledger = this.settlements.find(
      (item) => item.orderId === orderId && item.transactionId === transactionId,
    );
    return ledger ? cloneSettlementLedger(ledger) : undefined;
  }

  async createSettlementLedger(input: CreateSettlementLedgerInput): Promise<SettlementLedger> {
    const existing = await this.findSettlementLedger(input.orderId, input.transactionId);
    if (existing) {
      return existing;
    }

    const ledger: SettlementLedger = {
      id: input.id,
      orderId: input.orderId,
      transactionId: input.transactionId,
      entries: input.entries.map((entry) => ({ ...entry })),
    };
    this.settlements.push(ledger);
    return cloneSettlementLedger(ledger);
  }

  async listSettlements(): Promise<SettlementLedger[]> {
    return this.settlements.map(cloneSettlementLedger);
  }

  async findMerchant(merchantId: string): Promise<Merchant | undefined> {
    const merchant = this.merchants.find((item) => item.id === merchantId);
    return merchant ? { ...merchant } : undefined;
  }

  async saveMerchant(merchant: Merchant): Promise<Merchant> {
    const index = this.merchants.findIndex((item) => item.id === merchant.id);
    if (index === -1) {
      throw new Error('Merchant not found');
    }
    this.merchants[index] = { ...merchant };
    return { ...this.merchants[index] };
  }

  async findTechnician(technicianId: string): Promise<Technician | undefined> {
    const technician = this.technicians.find((item) => item.id === technicianId);
    return technician ? { ...technician } : undefined;
  }

  async saveTechnician(technician: Technician): Promise<Technician> {
    const index = this.technicians.findIndex((item) => item.id === technician.id);
    if (index === -1) {
      throw new Error('Technician not found');
    }
    this.technicians[index] = { ...technician };
    return { ...this.technicians[index] };
  }

  async createSafetyEvent(input: CreateSafetyEventInput): Promise<SafetyEvent> {
    const event: SafetyEvent = {
      id: `safety-${this.safetySequence++}`,
      orderId: input.orderId,
      reporterRole: input.reporterRole,
      reporterId: input.reporterId,
      reason: input.reason,
      createdAt: new Date().toISOString(),
    };
    this.safetyEvents.push(event);
    return { ...event };
  }
}

function cloneService(service: ServiceItem): ServiceItem {
  return { ...service };
}

function cloneOrder(order: OrderRecord): OrderRecord {
  return { ...order };
}

function cloneSettlementLedger(ledger: SettlementLedger): SettlementLedger {
  return {
    ...ledger,
    entries: ledger.entries.map((entry) => ({ ...entry })),
  };
}
