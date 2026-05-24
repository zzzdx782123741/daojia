import { Inject, Injectable } from '@nestjs/common';
import {
  OrderStatus,
  Role,
  assertOrderStatusTransition,
  calculateSettlement,
} from '@daojia/shared';
import {
  DAOJIA_REPOSITORY,
  DaojiaRepository,
  Merchant,
  OrderRecord,
  SafetyEvent,
  ServiceItem,
  SettlementLedger,
  Technician,
} from './persistence/daojia.repository';

@Injectable()
export class DaojiaService {
  constructor(
    @Inject(DAOJIA_REPOSITORY)
    private readonly repository: DaojiaRepository,
  ) {}

  async listServices(): Promise<ServiceItem[]> {
    return this.repository.listActiveServices();
  }

  async listOrders(): Promise<OrderRecord[]> {
    return this.repository.listOrders();
  }

  async listSettlements(): Promise<SettlementLedger[]> {
    return this.repository.listSettlements();
  }

  async createOrder(input: {
    customerId: string;
    serviceId: string;
    scheduledStart: string;
    address: string;
  }): Promise<OrderRecord> {
    const service = await this.repository.findActiveService(input.serviceId);
    if (!service) {
      throw new Error('Service is not available');
    }

    return this.repository.createOrder({
      customerId: input.customerId,
      serviceId: service.id,
      scheduledStart: input.scheduledStart,
      address: input.address,
      amountCents: service.amountCents,
      chargeModel: service.chargeModel,
    });
  }

  async createPrepay(orderId: string): Promise<{
    orderId: string;
    prepayId: string;
    paymentProvider: 'MOCK_WECHAT';
  }> {
    const order = await this.getOrder(orderId);
    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      throw new Error('Only pending payment orders can create prepay');
    }
    return {
      orderId,
      prepayId: `mock-prepay-${orderId}`,
      paymentProvider: 'MOCK_WECHAT',
    };
  }

  async handlePaymentCallback(input: {
    orderId: string;
    transactionId: string;
  }): Promise<SettlementLedger> {
    const existing = await this.repository.findSettlementLedger(
      input.orderId,
      input.transactionId,
    );
    if (existing) {
      return existing;
    }

    const order = await this.getOrder(input.orderId);
    await this.transitionOrder(order, OrderStatus.PAID);
    const settlement = calculateSettlement({
      amountCents: order.amountCents,
      chargeModel: order.chargeModel,
    });

    // 幂等约束放在仓储边界，未来 Prisma 实现可直接映射为唯一索引和 upsert。
    return this.repository.createSettlementLedger({
      id: `settlement-${order.id}`,
      orderId: order.id,
      transactionId: input.transactionId,
      entries: settlement.entries,
    });
  }

  async assignOrder(orderId: string, technicianId: string): Promise<OrderRecord> {
    const order = await this.getOrder(orderId);
    const technician = await this.repository.findTechnician(technicianId);
    if (!technician) {
      throw new Error('Technician not found');
    }
    order.technicianId = technician.id;
    return this.transitionOrder(order, OrderStatus.ASSIGNED);
  }

  async acceptAssignedOrder(orderId: string, technicianId: string): Promise<OrderRecord> {
    const order = await this.getOrder(orderId);
    const technician = await this.repository.findTechnician(technicianId);
    if (!technician || technician.auditStatus !== 'APPROVED') {
      throw new Error('Technician must be approved before accepting orders');
    }
    if (order.technicianId !== technicianId) {
      throw new Error('Technician can only operate assigned orders');
    }
    return this.transitionOrder(order, OrderStatus.ACCEPTED);
  }

  async updateTechnicianOrderStatus(
    orderId: string,
    technicianId: string,
    status: OrderStatus,
  ): Promise<OrderRecord> {
    const order = await this.getOrder(orderId);
    if (order.technicianId !== technicianId) {
      throw new Error('Technician can only operate assigned orders');
    }
    return this.transitionOrder(order, status);
  }

  async reportSafetyEvent(input: {
    orderId: string;
    reporterRole: Role;
    reporterId: string;
    reason: string;
  }): Promise<SafetyEvent> {
    const order = await this.getOrder(input.orderId);
    await this.transitionOrder(order, OrderStatus.DISPUTED);
    return this.repository.createSafetyEvent(input);
  }

  async auditMerchant(merchantId: string, approved: boolean): Promise<Merchant> {
    const merchant = await this.repository.findMerchant(merchantId);
    if (!merchant) {
      throw new Error('Merchant not found');
    }
    merchant.auditStatus = approved ? 'APPROVED' : 'REJECTED';
    return this.repository.saveMerchant(merchant);
  }

  async auditTechnician(technicianId: string, approved: boolean): Promise<Technician> {
    const technician = await this.repository.findTechnician(technicianId);
    if (!technician) {
      throw new Error('Technician not found');
    }
    technician.auditStatus = approved ? 'APPROVED' : 'REJECTED';
    return this.repository.saveTechnician(technician);
  }

  private async getOrder(orderId: string): Promise<OrderRecord> {
    const order = await this.repository.findOrder(orderId);
    if (!order) {
      throw new Error('Order not found');
    }
    return order;
  }

  private async transitionOrder(order: OrderRecord, status: OrderStatus): Promise<OrderRecord> {
    assertOrderStatusTransition(order.status, status);
    return this.repository.saveOrder({ ...order, status });
  }
}
