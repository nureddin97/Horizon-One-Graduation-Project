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
import { CreateItemDto } from './dto/create-item.dto';
import { ItemsService } from './items.service';
import type { ItemTypeFilter } from './items.service';

@Controller('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Get()
  findAll(
    @CurrentUser() currentUser: User,
    @Query('itemType') itemType?: ItemTypeFilter,
    @Query('search') search?: string,
  ) {
    return this.itemsService.findAll(
      currentUser,
      itemType ?? 'All',
      search ?? '',
    );
  }

  @Get('lookup')
  findLookup(@CurrentUser() currentUser: User) {
    return this.itemsService.findLookup(currentUser);
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createItemDto: CreateItemDto,
  ) {
    return this.itemsService.create(createItemDto, currentUser);
  }

  @Get(':id/price-history')
  getPriceHistory(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Query('limit') limit?: string,
  ) {
    return this.itemsService.getPriceHistory(
      id,
      currentUser,
      limit == null ? undefined : Number(limit),
    );
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateItemDto: CreateItemDto,
  ) {
    return this.itemsService.update(id, updateItemDto, currentUser);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.itemsService.remove(id, currentUser);
  }
}
