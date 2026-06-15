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
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CreateReturnDto } from './dto/create-return.dto';
import { UpdateRefundDto } from './dto/update-refund.dto';
import { RecordReturnRefundDto } from './dto/record-return-refund.dto';
import { ReceiveReturnDto } from './dto/receive-return.dto';
import { ReverseReturnRestockDto } from './dto/reverse-return-restock.dto';
import { UpdateReturnDto } from './dto/update-return.dto';
import { ReturnsService } from './returns.service';

@Controller('returns')
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Get()
  findAll(
    @CurrentUser() currentUser: User,
    @Query('status') status?: string,
    @Query('refundStatus') refundStatus?: string,
    @Query('search') search?: string,
  ) {
    return this.returnsService.findAll(currentUser, {
      status,
      refundStatus,
      search,
    });
  }

  @Get('order/:orderId')
  findForOrder(
    @CurrentUser() currentUser: User,
    @Param('orderId', ParseIntPipe) orderId: number,
  ) {
    return this.returnsService.findForOrder(currentUser, orderId);
  }

  @Get(':id')
  findOne(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.returnsService.findOne(currentUser, id);
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createReturnDto: CreateReturnDto,
  ) {
    return this.returnsService.create(currentUser, createReturnDto);
  }

  @Put(':id')
  update(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateReturnDto: UpdateReturnDto,
  ) {
    return this.returnsService.update(currentUser, id, updateReturnDto);
  }

  @Post(':id/approve')
  approve(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.returnsService.approve(currentUser, id);
  }

  @Post(':id/reject')
  reject(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.returnsService.reject(currentUser, id);
  }

  @Post(':id/receive')
  receive(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() receiveReturnDto: ReceiveReturnDto,
  ) {
    return this.returnsService.receive(currentUser, id, receiveReturnDto);
  }

  @Post(':id/reverse-restock')
  reverseRestock(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() reverseReturnRestockDto: ReverseReturnRestockDto,
  ) {
    return this.returnsService.reverseRestock(
      currentUser,
      id,
      reverseReturnRestockDto,
    );
  }

  @Post(':id/complete')
  complete(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.returnsService.complete(currentUser, id);
  }

  @Post(':id/cancel')
  cancel(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.returnsService.cancel(currentUser, id);
  }

  @Post(':id/refund')
  updateRefund(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateRefundDto: UpdateRefundDto,
  ) {
    return this.returnsService.updateRefund(currentUser, id, updateRefundDto);
  }

  @Post(':id/record-refund')
  recordRefund(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() recordReturnRefundDto: RecordReturnRefundDto,
  ) {
    return this.returnsService.recordRefund(
      currentUser,
      id,
      recordReturnRefundDto,
    );
  }

  @Post(':id/refund-records/:recordId/cancel')
  cancelRefundRecord(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
    @Param('recordId', ParseIntPipe) recordId: number,
  ) {
    return this.returnsService.cancelRefundRecord(currentUser, id, recordId);
  }

  @Delete(':id')
  remove(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.returnsService.remove(currentUser, id);
  }
}
