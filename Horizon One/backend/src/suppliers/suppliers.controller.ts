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
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  findAll(
    @CurrentUser() currentUser: User,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.suppliersService.findAll(
      String(currentUser.id),
      search,
      status,
    );
  }

  @Get('lookup')
  findLookup(@CurrentUser() currentUser: User) {
    return this.suppliersService.findLookup(String(currentUser.id));
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createSupplierDto: CreateSupplierDto,
  ) {
    return this.suppliersService.create(
      createSupplierDto,
      String(currentUser.id),
    );
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateSupplierDto: CreateSupplierDto,
  ) {
    return this.suppliersService.update(
      id,
      updateSupplierDto,
      String(currentUser.id),
    );
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.suppliersService.remove(id, String(currentUser.id));
  }
}
