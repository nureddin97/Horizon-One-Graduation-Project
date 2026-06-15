import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import {
  InventoryMovementQuery,
  InventoryMovementsService,
} from './inventory-movements.service';
import type { InventoryMovementItemType } from './schemas/inventory-movement.schema';

@Controller()
export class InventoryMovementsController {
  constructor(
    private readonly inventoryMovementsService: InventoryMovementsService,
  ) {}

  @Get('inventory-movements')
  findRecent(
    @CurrentUser() currentUser: User,
    @Query('itemType') itemType?: InventoryMovementItemType | 'All',
    @Query('movementGroup')
    movementGroup?: InventoryMovementQuery['movementGroup'],
    @Query('since') since?: string,
    @Query('search') search?: string,
    @Query('locationId') locationId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.inventoryMovementsService.findRecent(String(currentUser.id), {
      itemType,
      movementGroup,
      since,
      search,
      locationId:
        locationId == null || locationId === 'All' ? 'All' : Number(locationId),
      limit: limit == null ? undefined : Number(limit),
    });
  }

  @Get('items/:id/stock-history')
  findForItem(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Query('limit') limit?: string,
  ) {
    return this.inventoryMovementsService.findForItem(
      id,
      String(currentUser.id),
      limit == null ? undefined : Number(limit),
    );
  }

  @Patch('items/:id/adjust-stock')
  adjustStock(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() adjustStockDto: AdjustStockDto,
  ) {
    return this.inventoryMovementsService.adjustStock(
      id,
      adjustStockDto,
      String(currentUser.id),
    );
  }
}
