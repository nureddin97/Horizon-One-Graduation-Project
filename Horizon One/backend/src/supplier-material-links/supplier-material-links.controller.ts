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
import { CreateSupplierMaterialLinkDto } from './dto/create-supplier-material-link.dto';
import { UpdateSupplierMaterialLinkDto } from './dto/update-supplier-material-link.dto';
import { SupplierMaterialLinksService } from './supplier-material-links.service';

@Controller('supplier-material-links')
export class SupplierMaterialLinksController {
  constructor(
    private readonly supplierMaterialLinksService: SupplierMaterialLinksService,
  ) {}

  @Get()
  findAll(
    @CurrentUser() currentUser: User,
    @Query('supplierId') supplierId?: string,
    @Query('materialItemId') materialItemId?: string,
  ) {
    return this.supplierMaterialLinksService.findAll(currentUser, {
      supplierId: supplierId ? Number(supplierId) : undefined,
      materialItemId: materialItemId ? Number(materialItemId) : undefined,
    });
  }

  @Get('material/:materialItemId')
  findForMaterial(
    @Param('materialItemId', ParseIntPipe) materialItemId: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.supplierMaterialLinksService.findForMaterial(
      materialItemId,
      currentUser,
    );
  }

  @Get('supplier/:supplierId')
  findForSupplier(
    @Param('supplierId', ParseIntPipe) supplierId: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.supplierMaterialLinksService.findForSupplier(
      supplierId,
      currentUser,
    );
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createDto: CreateSupplierMaterialLinkDto,
  ) {
    return this.supplierMaterialLinksService.create(createDto, currentUser);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateDto: UpdateSupplierMaterialLinkDto,
  ) {
    return this.supplierMaterialLinksService.update(id, updateDto, currentUser);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.supplierMaterialLinksService.remove(id, currentUser);
  }
}
