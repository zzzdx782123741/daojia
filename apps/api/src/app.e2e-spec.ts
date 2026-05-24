import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './app.module';
import { DAOJIA_REPOSITORY, DaojiaRepository } from './persistence/daojia.repository';

describe('Daojia API MVP', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const repository = moduleRef.get<DaojiaRepository>(DAOJIA_REPOSITORY);
    await repository.reset();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('denies settlement data to customers', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/settlements')
      .set('x-role', 'CUSTOMER')
      .set('x-user-id', 'customer-1')
      .expect(403);
  });

  it('creates an order, handles payment callback idempotently, and exposes one settlement ledger', async () => {
    const orderResponse = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('x-role', 'CUSTOMER')
      .set('x-user-id', 'customer-1')
      .send({
        serviceId: 'service-shoulder-neck',
        scheduledStart: '2026-06-01T12:00:00.000Z',
        address: '佛山市禅城区季华路',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/orders/${orderResponse.body.id}/pay`)
      .set('x-role', 'CUSTOMER')
      .set('x-user-id', 'customer-1')
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/payments/mock-callback')
      .send({ orderId: orderResponse.body.id, transactionId: 'wx-tx-001' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/payments/mock-callback')
      .send({ orderId: orderResponse.body.id, transactionId: 'wx-tx-001' })
      .expect(201);

    const settlements = await request(app.getHttpServer())
      .get('/api/v1/settlements')
      .set('x-role', 'CITY_OPERATOR')
      .set('x-user-id', 'ops-1')
      .expect(200);

    expect(settlements.body).toHaveLength(1);
    expect(settlements.body[0].entries).toHaveLength(4);
  });

  it('blocks unaudited technicians and then allows audited technicians to complete fulfillment', async () => {
    const order = await paidAssignedOrder(app, 'tech-001');

    await request(app.getHttpServer())
      .post(`/api/v1/technician/orders/${order.id}/accept`)
      .set('x-role', 'TECHNICIAN')
      .set('x-user-id', 'tech-001')
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/v1/admin/technicians/tech-001/audit')
      .set('x-role', 'PLATFORM_ADMIN')
      .set('x-user-id', 'admin-1')
      .send({ approved: true })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/technician/orders/${order.id}/accept`)
      .set('x-role', 'TECHNICIAN')
      .set('x-user-id', 'tech-001')
      .expect(201);

    for (const status of ['EN_ROUTE', 'ARRIVED', 'IN_SERVICE', 'COMPLETED']) {
      await request(app.getHttpServer())
        .post(`/api/v1/technician/orders/${order.id}/status`)
        .set('x-role', 'TECHNICIAN')
        .set('x-user-id', 'tech-001')
        .send({ status })
        .expect(201);
    }

    const orders = await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('x-role', 'CITY_OPERATOR')
      .set('x-user-id', 'ops-1')
      .expect(200);

    expect(orders.body[0].status).toBe('COMPLETED');
  });

  it('records technician safety events and marks the order disputed', async () => {
    const order = await paidAssignedOrder(app, 'tech-001');

    await request(app.getHttpServer())
      .post('/api/v1/admin/technicians/tech-001/audit')
      .set('x-role', 'PLATFORM_ADMIN')
      .set('x-user-id', 'admin-1')
      .send({ approved: true })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/technician/orders/${order.id}/accept`)
      .set('x-role', 'TECHNICIAN')
      .set('x-user-id', 'tech-001')
      .expect(201);

    const safety = await request(app.getHttpServer())
      .post('/api/v1/safety/events')
      .set('x-role', 'TECHNICIAN')
      .set('x-user-id', 'tech-001')
      .send({ orderId: order.id, reason: 'CUSTOMER_ADDRESS_RISK' })
      .expect(201);

    expect(safety.body.reason).toBe('CUSTOMER_ADDRESS_RISK');

    const orders = await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('x-role', 'CITY_OPERATOR')
      .set('x-user-id', 'ops-1')
      .expect(200);

    expect(orders.body[0].status).toBe('DISPUTED');
  });
});

async function paidAssignedOrder(app: INestApplication, technicianId: string) {
  const order = await request(app.getHttpServer())
    .post('/api/v1/orders')
    .set('x-role', 'CUSTOMER')
    .set('x-user-id', 'customer-1')
    .send({
      serviceId: 'service-shoulder-neck',
      scheduledStart: '2026-06-01T12:00:00.000Z',
      address: '佛山市禅城区季华路',
    })
    .expect(201);

  await request(app.getHttpServer())
    .post('/api/v1/orders/' + order.body.id + '/pay')
    .set('x-role', 'CUSTOMER')
    .set('x-user-id', 'customer-1')
    .expect(201);

  await request(app.getHttpServer())
    .post('/api/v1/payments/mock-callback')
    .send({ orderId: order.body.id, transactionId: `wx-${order.body.id}` })
    .expect(201);

  await request(app.getHttpServer())
    .post(`/api/v1/orders/${order.body.id}/assign`)
    .set('x-role', 'CITY_OPERATOR')
    .set('x-user-id', 'ops-1')
    .send({ technicianId })
    .expect(201);

  return order.body;
}
