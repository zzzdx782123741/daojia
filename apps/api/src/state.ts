import {
  ChargeModel,
  OrderStatus,
  Role,
  SettlementEntry,
  assertOrderStatusTransition,
  calculateSettlement,
} from '@daojia/shared';

export type AuditStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ServiceItem {
  id: string;
  name: string;
  city: string;
  durationMinutes: number;
  amountCents: number;
  chargeModel: ChargeModel;
  active: boolean;
}

export interface Merchant {
  id: string;
  name: string;
  auditStatus: AuditStatus;
}

export interface Technician {
  id: string;
  name: string;
  auditStatus: AuditStatus;
  merchantId?: string;
}

export interface OrderRecord {
  id: string;
  customerId: string;
  serviceId: string;
  scheduledStart: string;
  address: string;
  amountCents: number;
  chargeModel: ChargeModel;
  status: OrderStatus;
  technicianId?: string;
}

export interface SettlementLedger {
  id: string;
  orderId: string;
  transactionId: string;
  entries: SettlementEntry[];
}

export interface SafetyEvent {
  id: string;
  orderId: string;
  reporterRole: Role;
  reporterId: string;
  reason: string;
  createdAt: string;
}

class AppState {
  services: ServiceItem[] = [];
  merchants: Merchant[] = [];
  technicians: Technician[] = [];
  orders: OrderRecord[] = [];
  settlements: SettlementLedger[] = [];
  safetyEvents: SafetyEvent[] = [];
  private orderSequence = 1;
  private safetySequence = 1;

  reset(): void {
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

  createOrder(input: {
    customerId: string;
    serviceId: string;
    scheduledStart: string;
    address: string;
  }): OrderRecord {
    const service = this.services.find((item) => item.id === input.serviceId && item.active);
    if (!service) {
      throw new Error('Service is not available');
    }

    const order: OrderRecord = {
      id: `order-${this.orderSequence++}`,
      customerId: input.customerId,
      serviceId: service.id,
      scheduledStart: input.scheduledStart,
      address: input.address,
      amountCents: service.amountCents,
      chargeModel: service.chargeModel,
      status: OrderStatus.PENDING_PAYMENT,
    };
    this.orders.push(order);
    return order;
  }

  findOrder(orderId: string): OrderRecord {
    const order = this.orders.find((item) => item.id === orderId);
    if (!order) {
      throw new Error('Order not found');
    }
    return order;
  }

  transitionOrder(order: OrderRecord, status: OrderStatus): OrderRecord {
    assertOrderStatusTransition(order.status, status);
    order.status = status;
    return order;
  }

  markPaid(orderId: string, transactionId: string): SettlementLedger {
    const existing = this.settlements.find(
      (ledger) => ledger.orderId === orderId && ledger.transactionId === transactionId,
    );
    if (existing) {
      return existing;
    }

    const order = this.findOrder(orderId);
    this.transitionOrder(order, OrderStatus.PAID);
    const settlement = calculateSettlement({
      amountCents: order.amountCents,
      chargeModel: order.chargeModel,
    });
    const ledger: SettlementLedger = {
      id: `settlement-${order.id}`,
      orderId: order.id,
      transactionId,
      entries: settlement.entries,
    };
    this.settlements.push(ledger);
    return ledger;
  }

  recordSafetyEvent(input: {
    orderId: string;
    reporterRole: Role;
    reporterId: string;
    reason: string;
  }): SafetyEvent {
    const order = this.findOrder(input.orderId);
    order.status = OrderStatus.DISPUTED;
    const event: SafetyEvent = {
      id: `safety-${this.safetySequence++}`,
      orderId: input.orderId,
      reporterRole: input.reporterRole,
      reporterId: input.reporterId,
      reason: input.reason,
      createdAt: new Date().toISOString(),
    };
    this.safetyEvents.push(event);
    return event;
  }
}

export const appState = new AppState();
appState.reset();
