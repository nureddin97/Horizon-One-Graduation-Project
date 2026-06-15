import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  findAll(@CurrentUser() currentUser: User) {
    return this.customersService.findAll(String(currentUser.id));
  }

  @Get('lookup')
  findLookup(@CurrentUser() currentUser: User) {
    return this.customersService.findLookup(String(currentUser.id));
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createCustomerDto: CreateCustomerDto,
  ) {
    return this.customersService.create(
      createCustomerDto,
      String(currentUser.id),
    );
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateCustomerDto: CreateCustomerDto,
  ) {
    return this.customersService.update(
      id,
      updateCustomerDto,
      String(currentUser.id),
    );
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.customersService.remove(id, String(currentUser.id));
  }
}
