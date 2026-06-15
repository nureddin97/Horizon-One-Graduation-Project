import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CreateMaterialRequirementDto } from './dto/create-material-requirement.dto';
import { MaterialRequirementsService } from './material-requirements.service';

@Controller('items/:productItemId/material-requirements')
export class MaterialRequirementsController {
  constructor(
    private readonly materialRequirementsService: MaterialRequirementsService,
  ) {}

  @Get()
  findAllForProduct(
    @Param('productItemId', ParseIntPipe) productItemId: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.materialRequirementsService.findAllForProduct(
      productItemId,
      currentUser,
    );
  }

  @Post()
  create(
    @Param('productItemId', ParseIntPipe) productItemId: number,
    @CurrentUser() currentUser: User,
    @Body() createMaterialRequirementDto: CreateMaterialRequirementDto,
  ) {
    return this.materialRequirementsService.create(
      productItemId,
      createMaterialRequirementDto,
      currentUser,
    );
  }

  @Patch(':requirementId')
  update(
    @Param('productItemId', ParseIntPipe) productItemId: number,
    @Param('requirementId', ParseIntPipe) requirementId: number,
    @CurrentUser() currentUser: User,
    @Body() updateMaterialRequirementDto: CreateMaterialRequirementDto,
  ) {
    return this.materialRequirementsService.update(
      productItemId,
      requirementId,
      updateMaterialRequirementDto,
      currentUser,
    );
  }

  @Delete(':requirementId')
  remove(
    @Param('productItemId', ParseIntPipe) productItemId: number,
    @Param('requirementId', ParseIntPipe) requirementId: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.materialRequirementsService.remove(
      productItemId,
      requirementId,
      currentUser,
    );
  }
}
