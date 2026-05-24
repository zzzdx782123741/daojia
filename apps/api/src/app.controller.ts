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
import { DaojiaService } from './daojia.service';

@Controller('/api/v1')
export class AppController {
  constructor(private readonly daojiaService: DaojiaService) {}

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
  async listServices() {
    return this.daojiaService.listServices();
  }

  @Get('/orders')
  async listOrders(@Headers('x-role') role: Role) {
    requireAnyRole(role, [Role.MERCHANT_ADMIN, Role.CITY_OPERATOR, Role.PLATFORM_ADMIN]);
    return this.daojiaService.listOrders();
  }

  @Post('/orders')
  async createOrder(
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
      return await this.daojiaService.createOrder({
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
  async createPrepay(@Headers('x-role') role: Role, @Param('id') orderId: string) {
    requireAnyRole(role, [Role.CUSTOMER]);
    try {
      return await this.daojiaService.createPrepay(orderId);
    } catch (error) {
      throw toConflict(error);
    }
  }

  @Post('/payments/mock-callback')
  async handleMockCallback(@Body() body: { orderId: string; transactionId: string }) {
    try {
      return await this.daojiaService.handlePaymentCallback(body);
    } catch (error) {
      throw toConflict(error);
    }
  }

  @Post('/orders/:id/assign')
  async assignOrder(
    @Headers('x-role') role: Role,
    @Param('id') orderId: string,
    @Body() body: { technicianId: string },
  ) {
    requireAnyRole(role, [Role.MERCHANT_ADMIN, Role.CITY_OPERATOR, Role.PLATFORM_ADMIN]);
    try {
      return await this.daojiaService.assignOrder(orderId, body.technicianId);
    } catch (error) {
      throw toHttpError(error);
    }
  }

  @Post('/technician/orders/:id/accept')
  async acceptOrder(
    @Headers('x-role') role: Role,
    @Headers('x-user-id') userId: string,
    @Param('id') orderId: string,
  ) {
    requireAnyRole(role, [Role.TECHNICIAN]);
    try {
      return await this.daojiaService.acceptAssignedOrder(orderId, userId);
    } catch (error) {
      throw toHttpError(error);
    }
  }

  @Post('/technician/orders/:id/status')
  async updateTechnicianOrderStatus(
    @Headers('x-role') role: Role,
    @Headers('x-user-id') userId: string,
    @Param('id') orderId: string,
    @Body() body: { status: OrderStatus },
  ) {
    requireAnyRole(role, [Role.TECHNICIAN]);
    try {
      return await this.daojiaService.updateTechnicianOrderStatus(orderId, userId, body.status);
    } catch (error) {
      throw toHttpError(error);
    }
  }

  @Post('/safety/events')
  async reportSafetyEvent(
    @Headers('x-role') role: Role,
    @Headers('x-user-id') userId: string,
    @Body() body: { orderId: string; reason: string },
  ) {
    requireAnyRole(role, [Role.CUSTOMER, Role.TECHNICIAN]);
    try {
      return await this.daojiaService.reportSafetyEvent({
        orderId: body.orderId,
        reporterRole: role,
        reporterId: userId,
        reason: body.reason,
      });
    } catch (error) {
      throw toConflict(error);
    }
  }

  @Get('/settlements')
  async listSettlements(@Headers('x-role') role: Role) {
    requireAnyRole(role, [Role.CITY_OPERATOR, Role.PLATFORM_ADMIN, Role.MERCHANT_ADMIN]);
    return this.daojiaService.listSettlements();
  }

  @Post('/admin/merchants/:id/audit')
  async auditMerchant(
    @Headers('x-role') role: Role,
    @Param('id') merchantId: string,
    @Body() body: { approved: boolean },
  ) {
    requireAnyRole(role, [Role.CITY_OPERATOR, Role.PLATFORM_ADMIN]);
    try {
      return await this.daojiaService.auditMerchant(merchantId, body.approved);
    } catch (error) {
      throw toNotFound(error);
    }
  }

  @Post('/admin/technicians/:id/audit')
  async auditTechnician(
    @Headers('x-role') role: Role,
    @Param('id') technicianId: string,
    @Body() body: { approved: boolean },
  ) {
    requireAnyRole(role, [Role.CITY_OPERATOR, Role.PLATFORM_ADMIN]);
    try {
      return await this.daojiaService.auditTechnician(technicianId, body.approved);
    } catch (error) {
      throw toNotFound(error);
    }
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

function toHttpError(error: unknown): ConflictException | ForbiddenException | NotFoundException {
  const message = error instanceof Error ? error.message : 'Operation conflict';
  if (message.includes('not found')) {
    return new NotFoundException(message);
  }
  if (message.includes('assigned orders')) {
    return new ForbiddenException(message);
  }
  return new ConflictException(message);
}
