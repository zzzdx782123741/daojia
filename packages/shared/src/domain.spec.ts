import {
  ChargeModel,
  OrderStatus,
  ProviderType,
  Role,
  assertValidSettlementInput,
  calculateSettlement,
  canTransitionOrderStatus,
} from './index';

describe('shared domain model', () => {
  it('defines the platform roles required by the MVP', () => {
    expect(Object.values(Role)).toEqual([
      'CUSTOMER',
      'TECHNICIAN',
      'MERCHANT_ADMIN',
      'CITY_OPERATOR',
      'PLATFORM_ADMIN',
    ]);
  });

  it('defines merchant and individual technician provider types', () => {
    expect(Object.values(ProviderType)).toEqual(['MERCHANT', 'INDIVIDUAL_TECHNICIAN']);
  });

  it('rejects illegal direct order completion from draft', () => {
    expect(canTransitionOrderStatus(OrderStatus.DRAFT, OrderStatus.COMPLETED)).toBe(false);
  });

  it('allows the technician fulfillment status chain after assignment', () => {
    expect(canTransitionOrderStatus(OrderStatus.ASSIGNED, OrderStatus.ACCEPTED)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.ACCEPTED, OrderStatus.EN_ROUTE)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.EN_ROUTE, OrderStatus.ARRIVED)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.ARRIVED, OrderStatus.IN_SERVICE)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.IN_SERVICE, OrderStatus.COMPLETED)).toBe(true);
  });

  it('splits platform orders without charging a SaaS fee', () => {
    const settlement = calculateSettlement({
      amountCents: 30000,
      chargeModel: ChargeModel.PLATFORM_COMMISSION,
    });

    expect(settlement.entries).toEqual([
      { party: 'PROVIDER', amountCents: 22500 },
      { party: 'CITY_OPERATOR', amountCents: 4500 },
      { party: 'PLATFORM', amountCents: 2100 },
      { party: 'RISK_RESERVE', amountCents: 900 },
    ]);
    expect(settlement.totalCents).toBe(30000);
  });

  it('charges merchant-owned orders only a technical service fee', () => {
    const settlement = calculateSettlement({
      amountCents: 30000,
      chargeModel: ChargeModel.MERCHANT_SAAS,
      technicalServiceFeeBps: 100,
    });

    expect(settlement.entries).toEqual([
      { party: 'PROVIDER', amountCents: 29700 },
      { party: 'PLATFORM', amountCents: 300 },
    ]);
    expect(settlement.totalCents).toBe(30000);
  });

  it('rejects attempts to combine platform commission with merchant SaaS fees', () => {
    expect(() =>
      assertValidSettlementInput({
        amountCents: 30000,
        chargeModel: ChargeModel.PLATFORM_COMMISSION,
        technicalServiceFeeBps: 100,
      }),
    ).toThrow('Platform orders cannot include a SaaS technical service fee');
  });
});
