import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CreateStockLocationDto } from './dto/create-stock-location.dto';
import { CreateStockTransferDto } from './dto/create-stock-transfer.dto';
import { ReverseStockTransferDto } from './dto/reverse-stock-transfer.dto';
import { StockLocationsService } from './stock-locations.service';

@Controller()
export class StockLocationsController {
  constructor(private readonly stockLocationsService: StockLocationsService) {}

  @Get('stock-locations')
  findAll(@CurrentUser() currentUser: User) {
    return this.stockLocationsService.findAll(String(currentUser.id));
  }

  @Get('stock-locations/lookup')
  findLookup(@CurrentUser() currentUser: User) {
    return this.stockLocationsService.findLookup(String(currentUser.id), false);
  }

  @Get('stock-locations/lookup/assigned')
  findAssignedLookup(@CurrentUser() currentUser: User) {
    return this.stockLocationsService.findLookup(String(currentUser.id), true);
  }

  @Post('stock-locations')
  create(
    @Body() createStockLocationDto: CreateStockLocationDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.stockLocationsService.create(
      createStockLocationDto,
      String(currentUser.id),
    );
  }

  @Patch('stock-locations/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStockLocationDto: CreateStockLocationDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.stockLocationsService.update(
      id,
      updateStockLocationDto,
      String(currentUser.id),
    );
  }

  @Patch('stock-locations/:id/deactivate')
  deactivate(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.stockLocationsService.deactivate(id, String(currentUser.id));
  }

  @Get('stock-transfers')
  findTransfers(@CurrentUser() currentUser: User) {
    return this.stockLocationsService.findTransfers(String(currentUser.id));
  }

  @Post('stock-transfers')
  createTransfer(
    @Body() createStockTransferDto: CreateStockTransferDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.stockLocationsService.createTransfer(
      createStockTransferDto,
      String(currentUser.id),
    );
  }

  @Post('stock-transfers/:id/reverse')
  reverseTransfer(
    @Param('id', ParseIntPipe) id: number,
    @Body() reverseStockTransferDto: ReverseStockTransferDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.stockLocationsService.reverseTransfer(
      id,
      reverseStockTransferDto,
      String(currentUser.id),
    );
  }
}
