import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ProductionJobStats,
  ProductionJobsService,
} from './production-jobs.service';
import { CreateProductionJobDto } from './dto/create-production-job.dto';
import { UpdateProductionJobStatusDto } from './dto/update-production-job-status.dto';
import { UpdateProductionJobDetailsDto } from './dto/update-production-job-details.dto';
import { CompleteProductionJobDto } from './dto/complete-production-job.dto';
import { ProductionJob } from './schemas/production-job.schema';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('production-jobs')
export class ProductionJobsController {
  constructor(private readonly productionJobsService: ProductionJobsService) {}

  @Get()
  findAll(@CurrentUser() currentUser: User) {
    return this.productionJobsService.findAll(String(currentUser.id));
  }

  @Get('stats')
  getStats(@CurrentUser() currentUser: User): Promise<ProductionJobStats> {
    return this.productionJobsService.getStats(String(currentUser.id));
  }

  @Get(':id/reopen-check')
  getReopenCheck(@Param('id') id: string, @CurrentUser() currentUser: User) {
    return this.productionJobsService.getReopenCheck(
      Number(id),
      String(currentUser.id),
    );
  }

  @Get(':id/material-requirements')
  getMaterialRequirementsSummary(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
  ) {
    return this.productionJobsService.getMaterialRequirementsSummary(
      Number(id),
      String(currentUser.id),
    );
  }

  @Get(':id/finished-items')
  getFinishedItemsSummary(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
  ) {
    return this.productionJobsService.getFinishedItemsSummary(
      Number(id),
      String(currentUser.id),
    );
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createProductionJobDto: CreateProductionJobDto,
  ) {
    return this.productionJobsService.create(
      createProductionJobDto,
      String(currentUser.id),
    );
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
    @Body() updateProductionJobStatusDto: UpdateProductionJobStatusDto,
  ) {
    return this.productionJobsService.updateStatus(
      Number(id),
      updateProductionJobStatusDto,
      String(currentUser.id),
    );
  }

  @Post(':id/complete')
  complete(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
    @Body() completeProductionJobDto: CompleteProductionJobDto,
  ) {
    return this.productionJobsService.complete(
      Number(id),
      completeProductionJobDto,
      String(currentUser.id),
    );
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
    @Body() updateProductionJobDetailsDto: UpdateProductionJobDetailsDto,
  ): Promise<ProductionJob> {
    return this.productionJobsService.update(
      Number(id),
      updateProductionJobDetailsDto,
      String(currentUser.id),
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() currentUser: User) {
    return this.productionJobsService.remove(
      Number(id),
      String(currentUser.id),
    );
  }
}
