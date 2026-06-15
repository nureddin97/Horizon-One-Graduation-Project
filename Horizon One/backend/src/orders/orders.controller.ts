import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { RecordOrderPaymentDto } from './dto/record-order-payment.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  findAll(@CurrentUser() currentUser: User) {
    return this.ordersService.findAll(String(currentUser.id));
  }

  @Get(':id/reopen-check')
  getReopenCheck(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.ordersService.getReopenCheck(id, String(currentUser.id));
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.create(createOrderDto, String(currentUser.id));
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.update(
      id,
      updateOrderDto,
      String(currentUser.id),
    );
  }

  @Post(':id/record-payment')
  recordPayment(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() recordOrderPaymentDto: RecordOrderPaymentDto,
  ) {
    return this.ordersService.recordPayment(
      id,
      recordOrderPaymentDto,
      String(currentUser.id),
    );
  }

  @Post(':id/payments/:financialRecordId/cancel')
  cancelPayment(
    @Param('id', ParseIntPipe) id: number,
    @Param('financialRecordId', ParseIntPipe) financialRecordId: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.ordersService.cancelPayment(
      id,
      financialRecordId,
      String(currentUser.id),
    );
  }

  @Post(':id/mark-ready-to-ship')
  markReadyToShip(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.ordersService.markReadyToShip(id, String(currentUser.id));
  }

  @Post(':id/complete')
  completeOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.ordersService.completeOrder(id, String(currentUser.id));
  }

  @Post(':id/cancel')
  cancelOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() cancelOrderDto: CancelOrderDto,
  ) {
    return this.ordersService.cancelOrder(
      id,
      cancelOrderDto,
      String(currentUser.id),
    );
  }

  @Post(':id/undo-cancel')
  undoCancelOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.ordersService.undoCancelOrder(id, String(currentUser.id));
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.ordersService.remove(id, String(currentUser.id));
  }
}
