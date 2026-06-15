import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { PurchaseOrdersService } from './purchase-orders.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { ReceivePurchaseOrderDto } from './dto/receive-purchase-order.dto';
import { RecordPurchasePaymentDto } from './dto/record-purchase-payment.dto';
import { ReversePurchaseReceivingDto } from './dto/reverse-purchase-receiving.dto';
import {
  PurchaseOrderApprovalActionDto,
  RejectPurchaseOrderDto,
} from './dto/purchase-order-approval-action.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('purchase-orders')
export class PurchaseOrdersController {
  constructor(private readonly purchaseOrdersService: PurchaseOrdersService) {}

  @Get()
  findAll(
    @CurrentUser() currentUser: User,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.purchaseOrdersService.findAll(
      String(currentUser.id),
      status,
      search,
    );
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createPurchaseOrderDto: CreatePurchaseOrderDto,
  ) {
    return this.purchaseOrdersService.create(
      createPurchaseOrderDto,
      String(currentUser.id),
    );
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updatePurchaseOrderDto: CreatePurchaseOrderDto,
  ) {
    return this.purchaseOrdersService.update(
      id,
      updatePurchaseOrderDto,
      String(currentUser.id),
    );
  }

  @Post(':id/receive')
  receive(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() receivePurchaseOrderDto: ReceivePurchaseOrderDto,
  ) {
    return this.purchaseOrdersService.receive(
      id,
      receivePurchaseOrderDto,
      String(currentUser.id),
    );
  }

  @Post(':id/reverse-receiving')
  reverseReceiving(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() reversePurchaseReceivingDto: ReversePurchaseReceivingDto,
  ) {
    return this.purchaseOrdersService.reverseReceiving(
      id,
      reversePurchaseReceivingDto,
      String(currentUser.id),
    );
  }

  @Post(':id/record-payment')
  recordPayment(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() recordPurchasePaymentDto: RecordPurchasePaymentDto,
  ) {
    return this.purchaseOrdersService.recordPayment(
      id,
      recordPurchasePaymentDto,
      String(currentUser.id),
    );
  }

  @Post(':id/submit-approval')
  submitForApproval(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.purchaseOrdersService.submitForApproval(
      id,
      String(currentUser.id),
    );
  }

  @Post(':id/approve')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() body: PurchaseOrderApprovalActionDto,
  ) {
    return this.purchaseOrdersService.approve(
      id,
      body,
      String(currentUser.id),
    );
  }

  @Post(':id/reject')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() body: RejectPurchaseOrderDto,
  ) {
    return this.purchaseOrdersService.reject(
      id,
      body,
      String(currentUser.id),
    );
  }

  @Post(':id/reopen')
  reopen(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.purchaseOrdersService.reopenRejected(
      id,
      String(currentUser.id),
    );
  }

  @Post(':id/mark-ordered')
  markOrdered(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.purchaseOrdersService.markOrdered(
      id,
      String(currentUser.id),
    );
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.purchaseOrdersService.remove(id, String(currentUser.id));
  }
}
