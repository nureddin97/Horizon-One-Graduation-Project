import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import {
  ShipmentDeliveredDto,
  ShipmentIssueDto,
  ShipmentNoteDto,
} from './dto/shipment-action.dto';
import { ShipmentsService } from './shipments.service';

@Controller('shipments')
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  @Get()
  findAll(
    @CurrentUser() currentUser: User,
    @Query('orderId') orderId?: string,
  ) {
    return this.shipmentsService.findAll(currentUser, orderId);
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createShipmentDto: CreateShipmentDto,
  ) {
    return this.shipmentsService.create(currentUser, createShipmentDto);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateShipmentDto: CreateShipmentDto,
  ) {
    return this.shipmentsService.update(id, currentUser, updateShipmentDto);
  }

  @Post(':id/ready')
  markReady(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: ShipmentNoteDto,
  ) {
    return this.shipmentsService.markReady(id, currentUser, dto);
  }

  @Post(':id/shipped')
  markShipped(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: ShipmentNoteDto,
  ) {
    return this.shipmentsService.markShipped(id, currentUser, dto);
  }

  @Post(':id/delivered')
  markDelivered(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: ShipmentDeliveredDto,
  ) {
    return this.shipmentsService.markDelivered(id, currentUser, dto);
  }

  @Post(':id/issue')
  markIssue(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: ShipmentIssueDto,
  ) {
    return this.shipmentsService.markIssue(id, currentUser, dto);
  }

  @Post(':id/cancel')
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: ShipmentNoteDto,
  ) {
    return this.shipmentsService.cancel(id, currentUser, dto);
  }

  @Post(':id/undo-latest-action')
  undoLatestAction(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: ShipmentNoteDto,
  ) {
    return this.shipmentsService.undoLatestAction(id, currentUser, dto);
  }
}
