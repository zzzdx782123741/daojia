import { OrderStatus, Role } from '@daojia/shared';
import { DaojiaService } from './daojia.service';
import { createSeededInMemoryDaojiaRepository } from './persistence/in-memory-daojia.repository';

describe('DaojiaService persistence boundary', () => {
  let service: DaojiaService;
  let repository: ReturnType<typeof createSeededInMemoryDaojiaRepository>;

  beforeEach(() => {
    repository = createSeededInMemoryDaojiaRepository();
    service = new DaojiaService(repository);
  });

  it('restores deterministic Foshan seed data for tests', async () => {
    const services = await service.listServices();
    const orders = await service.listOrders();
    const settlements = await service.listSettlements();

    expect(services).toEqual([
      expect.objectContaining({
        id: 'service-shoulder-neck',
        city: '佛山',
        active: true,
      }),
    ]);
    expect(orders).toEqual([]);
    expect(settlements).toEqual([]);
  });

  it('returns the existing settlement ledger for duplicate payment callbacks', async () => {
    const order = await service.createOrder({
      customerId: 'customer-1',
      serviceId: 'service-shoulder-neck',
      scheduledStart: '2026-06-01T12:00:00.000Z',
      address: '佛山市禅城区季华路',
    });

    const firstLedger = await service.handlePaymentCallback({
      orderId: order.id,
      transactionId: 'wx-tx-001',
    });
    const secondLedger = await service.handlePaymentCallback({
      orderId: order.id,
      transactionId: 'wx-tx-001',
    });

    expect(secondLedger).toEqual(firstLedger);
    await expect(service.listSettlements()).resolves.toHaveLength(1);
  });

  it('keeps technician audit and fulfillment rules in the service layer', async () => {
    const order = await createPaidAssignedOrder(service, 'tech-001');

    await expect(service.acceptAssignedOrder(order.id, 'tech-001')).rejects.toThrow(
      'Technician must be approved before accepting orders',
    );

    await service.auditTechnician('tech-001', true);
    await service.acceptAssignedOrder(order.id, 'tech-001');

    for (const status of [
      OrderStatus.EN_ROUTE,
      OrderStatus.ARRIVED,
      OrderStatus.IN_SERVICE,
      OrderStatus.COMPLETED,
    ]) {
      await service.updateTechnicianOrderStatus(order.id, 'tech-001', status);
    }

    const orders = await service.listOrders();
    expect(orders[0].status).toBe(OrderStatus.COMPLETED);
  });

  it('records safety events and marks the order disputed through the repository', async () => {
    const order = await createPaidAssignedOrder(service, 'tech-001');
    await service.auditTechnician('tech-001', true);
    await service.acceptAssignedOrder(order.id, 'tech-001');

    const event = await service.reportSafetyEvent({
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
    expect((await service.listOrders())[0].status).toBe(OrderStatus.DISPUTED);
  });
});

async function createPaidAssignedOrder(service: DaojiaService, technicianId: string) {
  const order = await service.createOrder({
    customerId: 'customer-1',
    serviceId: 'service-shoulder-neck',
    scheduledStart: '2026-06-01T12:00:00.000Z',
    address: '佛山市禅城区季华路',
  });
  await service.handlePaymentCallback({ orderId: order.id, transactionId: `wx-${order.id}` });
  await service.assignOrder(order.id, technicianId);
  return order;
}
