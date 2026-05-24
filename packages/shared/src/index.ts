export enum Role {
  CUSTOMER = 'CUSTOMER',
  TECHNICIAN = 'TECHNICIAN',
  MERCHANT_ADMIN = 'MERCHANT_ADMIN',
  CITY_OPERATOR = 'CITY_OPERATOR',
  PLATFORM_ADMIN = 'PLATFORM_ADMIN',
}

export enum ProviderType {
  MERCHANT = 'MERCHANT',
  INDIVIDUAL_TECHNICIAN = 'INDIVIDUAL_TECHNICIAN',
}

export enum OrderStatus {
  DRAFT = 'DRAFT',
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  PAID = 'PAID',
  ASSIGNED = 'ASSIGNED',
  ACCEPTED = 'ACCEPTED',
  EN_ROUTE = 'EN_ROUTE',
  ARRIVED = 'ARRIVED',
  IN_SERVICE = 'IN_SERVICE',
  COMPLETED = 'COMPLETED',
  CANCELED = 'CANCELED',
  REFUNDING = 'REFUNDING',
  REFUNDED = 'REFUNDED',
  DISPUTED = 'DISPUTED',
}

export enum ChargeModel {
  PLATFORM_COMMISSION = 'PLATFORM_COMMISSION',
  MERCHANT_SAAS = 'MERCHANT_SAAS',
}

export type SettlementParty = 'PROVIDER' | 'CITY_OPERATOR' | 'PLATFORM' | 'RISK_RESERVE';

export interface SettlementEntry {
  party: SettlementParty;
  amountCents: number;
}

export interface SettlementInput {
  amountCents: number;
  chargeModel: ChargeModel;
  providerBps?: number;
  cityOperatorBps?: number;
  platformBps?: number;
  riskReserveBps?: number;
  technicalServiceFeeBps?: number;
}

export interface SettlementResult {
  totalCents: number;
  entries: SettlementEntry[];
}

const allowedTransitions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.DRAFT]: [OrderStatus.PENDING_PAYMENT, OrderStatus.CANCELED],
  [OrderStatus.PENDING_PAYMENT]: [OrderStatus.PAID, OrderStatus.CANCELED],
  [OrderStatus.PAID]: [OrderStatus.ASSIGNED, OrderStatus.REFUNDING, OrderStatus.DISPUTED],
  [OrderStatus.ASSIGNED]: [OrderStatus.ACCEPTED, OrderStatus.REFUNDING, OrderStatus.DISPUTED],
  [OrderStatus.ACCEPTED]: [OrderStatus.EN_ROUTE, OrderStatus.DISPUTED],
  [OrderStatus.EN_ROUTE]: [OrderStatus.ARRIVED, OrderStatus.DISPUTED],
  [OrderStatus.ARRIVED]: [OrderStatus.IN_SERVICE, OrderStatus.DISPUTED],
  [OrderStatus.IN_SERVICE]: [OrderStatus.COMPLETED, OrderStatus.DISPUTED],
  [OrderStatus.REFUNDING]: [OrderStatus.REFUNDED],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return allowedTransitions[from]?.includes(to) ?? false;
}

export function assertOrderStatusTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransitionOrderStatus(from, to)) {
    throw new Error(`Illegal order status transition: ${from} -> ${to}`);
  }
}

export function assertValidSettlementInput(input: SettlementInput): void {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error('Settlement amount must be a positive integer in cents');
  }

  if (
    input.chargeModel === ChargeModel.PLATFORM_COMMISSION &&
    input.technicalServiceFeeBps !== undefined
  ) {
    throw new Error('Platform orders cannot include a SaaS technical service fee');
  }

  if (
    input.chargeModel === ChargeModel.MERCHANT_SAAS &&
    (input.providerBps !== undefined ||
      input.cityOperatorBps !== undefined ||
      input.platformBps !== undefined ||
      input.riskReserveBps !== undefined)
  ) {
    throw new Error('Merchant-owned orders cannot include platform commission splits');
  }
}

export function calculateSettlement(input: SettlementInput): SettlementResult {
  assertValidSettlementInput(input);

  if (input.chargeModel === ChargeModel.MERCHANT_SAAS) {
    const technicalServiceFeeBps = input.technicalServiceFeeBps ?? 0;
    const platformFee = toCentsByBps(input.amountCents, technicalServiceFeeBps);
    return {
      totalCents: input.amountCents,
      entries: compactEntries([
        { party: 'PROVIDER', amountCents: input.amountCents - platformFee },
        { party: 'PLATFORM', amountCents: platformFee },
      ]),
    };
  }

  const providerBps = input.providerBps ?? 7500;
  const cityOperatorBps = input.cityOperatorBps ?? 1500;
  const platformBps = input.platformBps ?? 700;
  const riskReserveBps = input.riskReserveBps ?? 300;
  const totalBps = providerBps + cityOperatorBps + platformBps + riskReserveBps;

  if (totalBps !== 10000) {
    throw new Error(`Platform commission split must equal 10000 bps, received ${totalBps}`);
  }

  return {
    totalCents: input.amountCents,
    entries: [
      { party: 'PROVIDER', amountCents: toCentsByBps(input.amountCents, providerBps) },
      { party: 'CITY_OPERATOR', amountCents: toCentsByBps(input.amountCents, cityOperatorBps) },
      { party: 'PLATFORM', amountCents: toCentsByBps(input.amountCents, platformBps) },
      { party: 'RISK_RESERVE', amountCents: toCentsByBps(input.amountCents, riskReserveBps) },
    ],
  };
}

function toCentsByBps(amountCents: number, bps: number): number {
  return Math.round((amountCents * bps) / 10000);
}

function compactEntries(entries: SettlementEntry[]): SettlementEntry[] {
  return entries.filter((entry) => entry.amountCents > 0);
}
