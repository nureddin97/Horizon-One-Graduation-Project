import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CreateFinancialRecordDto } from './dto/create-financial-record.dto';
import { FinancialRecordActionDto } from './dto/financial-record-action.dto';
import { FinancialRecordsService } from './financial-records.service';

@Controller('financial-records')
export class FinancialRecordsController {
  constructor(private readonly financialRecordsService: FinancialRecordsService) {}

  @Get()
  findAll(@CurrentUser() currentUser: User) {
    return this.financialRecordsService.findAll(currentUser);
  }

  @Get('summary')
  summary(@CurrentUser() currentUser: User) {
    return this.financialRecordsService.summary(currentUser);
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() dto: CreateFinancialRecordDto,
  ) {
    return this.financialRecordsService.createManual(currentUser, dto);
  }

  @Post(':id/confirm')
  confirm(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.financialRecordsService.confirm(currentUser, id);
  }

  @Post(':id/cancel')
  cancel(
    @CurrentUser() currentUser: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() _dto: FinancialRecordActionDto,
  ) {
    return this.financialRecordsService.cancel(currentUser, id);
  }
}
