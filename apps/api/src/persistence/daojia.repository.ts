import { ChargeModel, OrderStatus, Role, SettlementEntry } from '@daojia/shared';

export const DAOJIA_REPOSITORY = Symbol('DAOJIA_REPOSITORY');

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

export interface CreateOrderRecordInput {
  customerId: string;
  serviceId: string;
  scheduledStart: string;
  address: string;
  amountCents: number;
  chargeModel: ChargeModel;
}

export interface CreateSettlementLedgerInput {
  id: string;
  orderId: string;
  transactionId: string;
  entries: SettlementEntry[];
}

export interface CreateSafetyEventInput {
  orderId: string;
  reporterRole: Role;
  reporterId: string;
  reason: string;
}

export interface DaojiaRepository {
  reset(): Promise<void>;
  listActiveServices(): Promise<ServiceItem[]>;
  findActiveService(serviceId: string): Promise<ServiceItem | undefined>;
  createOrder(input: CreateOrderRecordInput): Promise<OrderRecord>;
  findOrder(orderId: string): Promise<OrderRecord | undefined>;
  saveOrder(order: OrderRecord): Promise<OrderRecord>;
  listOrders(): Promise<OrderRecord[]>;
  findSettlementLedger(
    orderId: string,
    transactionId: string,
  ): Promise<SettlementLedger | undefined>;
  createSettlementLedger(input: CreateSettlementLedgerInput): Promise<SettlementLedger>;
  listSettlements(): Promise<SettlementLedger[]>;
  findMerchant(merchantId: string): Promise<Merchant | undefined>;
  saveMerchant(merchant: Merchant): Promise<Merchant>;
  findTechnician(technicianId: string): Promise<Technician | undefined>;
  saveTechnician(technician: Technician): Promise<Technician>;
  createSafetyEvent(input: CreateSafetyEventInput): Promise<SafetyEvent>;
}
