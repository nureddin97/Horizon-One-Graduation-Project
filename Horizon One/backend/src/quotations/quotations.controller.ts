import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { QuotationNoteDto, RejectQuotationDto } from './dto/quotation-action.dto';
import { QuotationsService } from './quotations.service';

@Controller('quotations')
export class QuotationsController {
  constructor(private readonly quotationsService: QuotationsService) {}

  @Get()
  findAll(@CurrentUser() currentUser: User) {
    return this.quotationsService.findAll(currentUser);
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createQuotationDto: CreateQuotationDto,
  ) {
    return this.quotationsService.create(currentUser, createQuotationDto);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() updateQuotationDto: CreateQuotationDto,
  ) {
    return this.quotationsService.update(id, currentUser, updateQuotationDto);
  }

  @Post(':id/send')
  send(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: QuotationNoteDto,
  ) {
    return this.quotationsService.send(id, currentUser, dto);
  }

  @Post(':id/accept')
  accept(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: QuotationNoteDto,
  ) {
    return this.quotationsService.accept(id, currentUser, dto);
  }

  @Post(':id/reject')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: RejectQuotationDto,
  ) {
    return this.quotationsService.reject(id, currentUser, dto);
  }

  @Post(':id/cancel')
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
    @Body() dto: QuotationNoteDto,
  ) {
    return this.quotationsService.cancel(id, currentUser, dto);
  }

  @Post(':id/convert-to-order')
  convertToOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: User,
  ) {
    return this.quotationsService.convertToOrder(id, currentUser);
  }
}
