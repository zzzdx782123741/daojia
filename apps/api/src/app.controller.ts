import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { OrderStatus, Role } from '@daojia/shared';
import { appState } from './state';

@Controller('/api/v1')
export class AppController {
  @Post('/auth/wechat-login')
  login(@Body() body: { role?: Role; userId?: string }) {
    const role = body.role ?? Role.CUSTOMER;
    const userId = body.userId ?? `${role.toLowerCase()}-mock`;
    return {
      token: `mock-token:${role}:${userId}`,
      role,
      userId,
    };
  }

  @Get('/services')
  listServices() {
    return appState.services.filter((service) => service.active);
  }

  @Get('/orders')
  listOrders(@Headers('x-role') role: Role) {
    requireAnyRole(role, [Role.MERCHANT_ADMIN, Role.CITY_OPERATOR, Role.PLATFORM_ADMIN]);
    return appState.orders;
  }

  @Post('/orders')
  createOrder(
    @Headers('x-role') role: Role,
    @Headers('x-user-id') userId: string,
    @Body()
    body: {
      serviceId: string;
      scheduledStart: string;
      address: string;
    },
  ) {
    requireAnyRole(role, [Role.CUSTOMER]);
    try {
      return appState.createOrder({
        customerId: userId,
        serviceId: body.serviceId,
        scheduledStart: body.scheduledStart,
        address: body.address,
      });
    } catch (error) {
      throw toNotFound(error);
    }
  }

  @Post('/orders/:id/pay')
  createPrepay(@Headers('x-role') role: Role, @Param('id') orderId: string) {
    requireAnyRole(role, [Role.CUSTOMER]);
    const order = appState.findOrder(orderId);
    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      throw new ConflictException('Only pending payment orders can create prepay');
    }
    return {
      orderId,
      prepayId: `mock-prepay-${orderId}`,
      paymentProvider: 'MOCK_WECHAT',
    };
  }

  @Post('/payments/mock-callback')
  handleMockCallback(@Body() body: { orderId: string; transactionId: string }) {
    try {
      return appState.markPaid(body.orderId, body.transactionId);
    } catch (error) {
      throw toConflict(error);
    }
  }

  @Post('/orders/:id/assign')
  assignOrder(
    @Headers('x-role') role: Role,
    @Param('id') orderId: string,
    @Body() body: { technicianId: string },
  ) {
    requireAnyRole(role, [Role.MERCHANT_ADMIN, Role.CITY_OPERATOR, Role.PLATFORM_ADMIN]);
    const order = appState.findOrder(orderId);
    const technician = appState.technicians.find((item) => item.id === body.technicianId);
    if (!technician) {
      throw new NotFoundException('Technician not found');
    }
    order.technicianId = technician.id;
    try {
      return appState.transitionOrder(order, OrderStatus.ASSIGNED);
    } catch (error) {
      throw toConflict(error);
    }
  }

  @Post('/technician/orders/:id/accept')
  acceptOrder(
    @Headers('x-role') role: Role,
    @Headers('x-user-id') userId: string,
    @Param('id') orderId: string,
  ) {
    requireAnyRole(role, [Role.TECHNICIAN]);
    const order = appState.findOrder(orderId);
    const technician = appState.technicians.find((item) => item.id === userId);
    if (!technician || technician.auditStatus !== 'APPROVED') {
      throw new ConflictException('Technician must be approved before accepting orders');
    }
    if (order.technicianId !== userId) {
      throw new ForbiddenException('Technician can only operate assigned orders');
    }
    try {
      return appState.transitionOrder(order, OrderStatus.ACCEPTED);
    } catch (error) {
      throw toConflict(error);
    }
  }

  @Post('/technician/orders/:id/status')
  updateTechnicianOrderStatus(
    @Headers('x-role') role: Role,
    @Headers('x-user-id') userId: string,
    @Param('id') orderId: string,
    @Body() body: { status: OrderStatus },
  ) {
    requireAnyRole(role, [Role.TECHNICIAN]);
    const order = appState.findOrder(orderId);
    if (order.technicianId !== userId) {
      throw new ForbiddenException('Technician can only operate assigned orders');
    }
    try {
      return appState.transitionOrder(order, body.status);
    } catch (error) {
      throw toConflict(error);
    }
  }

  @Post('/safety/events')
  reportSafetyEvent(
    @Headers('x-role') role: Role,
    @Headers('x-user-id') userId: string,
    @Body() body: { orderId: string; reason: string },
  ) {
    requireAnyRole(role, [Role.CUSTOMER, Role.TECHNICIAN]);
    return appState.recordSafetyEvent({
      orderId: body.orderId,
      reporterRole: role,
      reporterId: userId,
      reason: body.reason,
    });
  }

  @Get('/settlements')
  listSettlements(@Headers('x-role') role: Role) {
    requireAnyRole(role, [Role.CITY_OPERATOR, Role.PLATFORM_ADMIN, Role.MERCHANT_ADMIN]);
    return appState.settlements;
  }

  @Post('/admin/merchants/:id/audit')
  auditMerchant(
    @Headers('x-role') role: Role,
    @Param('id') merchantId: string,
    @Body() body: { approved: boolean },
  ) {
    requireAnyRole(role, [Role.CITY_OPERATOR, Role.PLATFORM_ADMIN]);
    const merchant = appState.merchants.find((item) => item.id === merchantId);
    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }
    merchant.auditStatus = body.approved ? 'APPROVED' : 'REJECTED';
    return merchant;
  }

  @Post('/admin/technicians/:id/audit')
  auditTechnician(
    @Headers('x-role') role: Role,
    @Param('id') technicianId: string,
    @Body() body: { approved: boolean },
  ) {
    requireAnyRole(role, [Role.CITY_OPERATOR, Role.PLATFORM_ADMIN]);
    const technician = appState.technicians.find((item) => item.id === technicianId);
    if (!technician) {
      throw new NotFoundException('Technician not found');
    }
    technician.auditStatus = body.approved ? 'APPROVED' : 'REJECTED';
    return technician;
  }
}

function requireAnyRole(actual: Role | undefined, allowed: Role[]): void {
  if (!actual || !allowed.includes(actual)) {
    throw new ForbiddenException('Role is not allowed for this operation');
  }
}

function toConflict(error: unknown): ConflictException {
  return new ConflictException(error instanceof Error ? error.message : 'Operation conflict');
}

function toNotFound(error: unknown): NotFoundException {
  return new NotFoundException(error instanceof Error ? error.message : 'Resource not found');
}
