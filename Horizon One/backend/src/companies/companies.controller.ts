import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CompaniesService } from './companies.service';
import { UpdateCompanyDto } from './dto/update-company.dto';
import {
  CreateCustomerLabelDto,
  CreateLocationLabelDto,
} from './dto/customer-label.dto';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get('current')
  getCurrentCompany(@CurrentUser() currentUser: User) {
    return this.companiesService.getCurrentCompany(currentUser);
  }

  @Put('current')
  updateCurrentCompany(
    @CurrentUser() currentUser: User,
    @Body() updateCompanyDto: UpdateCompanyDto,
  ) {
    return this.companiesService.updateCurrentCompany(
      currentUser,
      updateCompanyDto,
    );
  }

  @Get('current/customer-labels')
  getCustomerLabels(@CurrentUser() currentUser: User) {
    return this.companiesService.getCustomerLabels(currentUser);
  }

  @Post('current/customer-labels')
  createCustomerLabel(
    @CurrentUser() currentUser: User,
    @Body() createCustomerLabelDto: CreateCustomerLabelDto,
  ) {
    return this.companiesService.createCustomerLabel(
      currentUser,
      createCustomerLabelDto,
    );
  }

  @Delete('current/customer-labels/:label')
  deleteCustomerLabel(
    @CurrentUser() currentUser: User,
    @Param('label') label: string,
    @Query('removeFromCustomers') removeFromCustomers?: string,
  ) {
    return this.companiesService.deleteCustomerLabel(
      currentUser,
      label,
      removeFromCustomers === 'true',
    );
  }

  @Get('current/location-labels')
  getLocationLabels(@CurrentUser() currentUser: User) {
    return this.companiesService.getLocationLabels(currentUser);
  }

  @Post('current/location-labels')
  createLocationLabel(
    @CurrentUser() currentUser: User,
    @Body() createLocationLabelDto: CreateLocationLabelDto,
  ) {
    return this.companiesService.createLocationLabel(
      currentUser,
      createLocationLabelDto,
    );
  }

  @Delete('current/location-labels/:label')
  deleteLocationLabel(
    @CurrentUser() currentUser: User,
    @Param('label') label: string,
    @Query('removeFromLocations') removeFromLocations?: string,
  ) {
    return this.companiesService.deleteLocationLabel(
      currentUser,
      label,
      removeFromLocations === 'true',
    );
  }
}
