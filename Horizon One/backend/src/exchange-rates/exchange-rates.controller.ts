import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/schemas/user.schema';
import { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';
import { ExchangeRatesService } from './exchange-rates.service';

@Controller('exchange-rates')
export class ExchangeRatesController {
  constructor(private readonly exchangeRatesService: ExchangeRatesService) {}

  @Get()
  findAll(@CurrentUser() currentUser: User) {
    return this.exchangeRatesService.findAll(currentUser);
  }

  @Post()
  create(
    @CurrentUser() currentUser: User,
    @Body() createDto: CreateExchangeRateDto,
  ) {
    return this.exchangeRatesService.create(currentUser, createDto);
  }

  @Delete(':id')
  remove(@CurrentUser() currentUser: User, @Param('id', ParseIntPipe) id: number) {
    return this.exchangeRatesService.remove(currentUser, id);
  }
}
